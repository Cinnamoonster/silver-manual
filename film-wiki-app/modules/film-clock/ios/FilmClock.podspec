Pod::Spec.new do |s|
  s.name = 'FilmClock'
  s.version = '1.0.0'
  s.summary = 'Monotonic elapsed time and audio route observations for Film Wiki'
  s.author = 'Film Wiki'
  s.license = { :type => 'Proprietary' }
  s.homepage = 'https://localhost/film-clock'
  s.platform = :ios, '16.4'
  s.source = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.frameworks = 'AVFoundation', 'Speech'
  s.swift_version = '5.9'
end
