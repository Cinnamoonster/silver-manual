import * as secure from 'expo-secure-store'
import { fetch } from 'expo/fetch'

// Always use Expo's native transport, even when RN's fetch polyfill is enabled.
// Both platform implementations disable following redirects in manual mode.
export const send = (url: string, init: RequestInit) => fetch(url, init)
export const load = secure.getItemAsync
export const put = (ref: string, value: string) =>
  secure.setItemAsync(ref, value, {
    keychainAccessible: secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
export const remove = secure.deleteItemAsync
