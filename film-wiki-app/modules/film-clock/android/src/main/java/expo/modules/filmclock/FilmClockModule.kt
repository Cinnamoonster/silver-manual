package expo.modules.filmclock

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.speech.tts.TextToSpeech
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.UUID

class FilmClockModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)
  private val audio get() = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  private val origin by lazy {
    runCatching {
      "android-boot-" + Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT)
    }.getOrElse { "android-process-" + UUID.randomUUID() }
  }
  private fun route(): String {
    val devices = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).map {
      when (it.type) {
        AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "扬声器"
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, AudioDeviceInfo.TYPE_BLUETOOTH_SCO -> "蓝牙"
        AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES -> "耳机"
        AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "听筒"
        else -> "设备 #" + it.type
      }
    }
    val stream = AudioManager.STREAM_MUSIC
    return "可用输出 " + devices.distinct().joinToString("/") + " · 音量 " +
      audio.getStreamVolume(stream) + "/" + audio.getStreamMaxVolume(stream)
  }
  private var previous = ""
  private var resetBars: (() -> Unit)? = null

  @Suppress("DEPRECATION")
  private fun darkroomBars(mode: String) {
    val activity = appContext.currentActivity ?: return
    activity.runOnUiThread {
      if (activity.isDestroyed) return@runOnUiThread
      if (mode == "normal") {
        resetBars?.invoke()
        resetBars = null
        return@runOnUiThread
      }
      val window = activity.window
      val bars = WindowInsetsControllerCompat(window, window.decorView)
      val nav = WindowInsetsCompat.Type.navigationBars()
      if (resetBars == null) {
        val wasLight = bars.isAppearanceLightNavigationBars
        val previousColor = window.navigationBarColor
        val contrast = Build.VERSION.SDK_INT >= 29 && window.isNavigationBarContrastEnforced
        val behavior = bars.systemBarsBehavior
        resetBars = {
          bars.show(nav)
          bars.systemBarsBehavior = behavior
          bars.isAppearanceLightNavigationBars = wasLight
          if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = contrast
          else window.navigationBarColor = previousColor
        }
      }
      bars.isAppearanceLightNavigationBars = false
      if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
      else window.navigationBarColor = android.graphics.Color.BLACK
      if (mode == "black") {
        bars.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        bars.hide(nav)
      } else bars.show(nav)
    }
  }
  // Request focus only for the duration of a spoken cue. Never replay a
  // countdown on focus gain. The runner decides what is still relevant.
  @Volatile private var hasFocus = false
  private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
    if (change < 0 && hasFocus) {
      sendEvent("onAudio", mapOf("event" to "interrupted", "route" to "播报被其他音频打断"))
    }
  }
  private val focusRequest by lazy {
    if (Build.VERSION.SDK_INT >= 26) {
      AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        .setAudioAttributes(AudioAttributes.Builder()
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .setUsage(AudioAttributes.USAGE_MEDIA).build())
        .setWillPauseWhenDucked(true)
        .setOnAudioFocusChangeListener(focusListener, Handler(Looper.getMainLooper()))
        .build()
    } else null
  }
  @Suppress("DEPRECATION")
  private fun speechFocus(enable: Boolean): Boolean {
    if (hasFocus == enable) return true
    return runCatching {
      if (enable) {
        val result = if (Build.VERSION.SDK_INT >= 26) audio.requestAudioFocus(requireNotNull(focusRequest))
          else audio.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        hasFocus = result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        hasFocus
      } else {
        hasFocus = false
        if (Build.VERSION.SDK_INT >= 26) audio.abandonAudioFocusRequest(requireNotNull(focusRequest))
          else audio.abandonAudioFocus(focusListener)
        true
      }
    }.getOrDefault(false)
  }
  private val callback = object: AudioDeviceCallback() {
    private fun update() {
      val current = route()
      if (current != previous) {
        previous = current
        sendEvent("onAudio", mapOf("event" to "route", "route" to current))
      }
    }
    override fun onAudioDevicesAdded(devices: Array<out AudioDeviceInfo>?) = update()
    override fun onAudioDevicesRemoved(devices: Array<out AudioDeviceInfo>?) = update()
  }

  override fun definition() = ModuleDefinition {
    Name("FilmClock")
    Events("onAudio")
    Function("reading") {
      mapOf("origin" to origin, "mono" to SystemClock.elapsedRealtime().toDouble())
    }
    Function("route") { route() }
    Function("darkroomBars") { mode: String -> darkroomBars(mode) }
    Function("speechFocus") { enable: Boolean -> speechFocus(enable) }
    OnActivityDestroys { resetBars = null }
    OnDestroy {
      speechFocus(false)
      darkroomBars("normal")
    }
    // Expo's portable Voice omits whether the synthesizer needs network access.
    AsyncFunction("offlineVoices") { promise: Promise ->
      val handler = Handler(Looper.getMainLooper())
      val app = context.applicationContext
      handler.post {
        var tts: TextToSpeech? = null
        var finished = false
        lateinit var timeout: Runnable
        fun finish(names: List<String>) {
          if (finished) return
          finished = true
          handler.removeCallbacks(timeout)
          promise.resolve(names)
          tts?.shutdown()
        }
        timeout = Runnable { finish(emptyList()) }
        handler.postDelayed(timeout, 4000)
        runCatching {
          tts = TextToSpeech(app) { status ->
            handler.post {
              val names = runCatching {
                if (status == TextToSpeech.SUCCESS && !finished) {
                  tts?.voices.orEmpty().filter {
                    !it.isNetworkConnectionRequired &&
                      TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features.orEmpty()
                  }.map { it.name }
                } else emptyList()
              }.getOrDefault(emptyList())
              finish(names)
            }
          }
        }.onFailure { finish(emptyList()) }
      }
      Unit
    }
    OnStartObserving {
      previous = route()
      audio.registerAudioDeviceCallback(callback, Handler(Looper.getMainLooper()))
    }
    OnStopObserving { audio.unregisterAudioDeviceCallback(callback) }
  }
}
