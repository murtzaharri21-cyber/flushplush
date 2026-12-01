// i18n wrapper – uses the generated table from the web game's 25 languages.
import 'i18n_data.dart';

String _lang = 'en';

const rtlLangs = {'ar', 'arz', 'ur', 'pnb'};

void setLang(String code) {
  _lang = kTables.containsKey(code) ? code : 'en';
}

String get lang => _lang;
bool get isRtl => rtlLangs.contains(_lang);

String t(String key, [Map<String, Object?>? vars]) {
  var s = kTables[_lang]?[key] ?? kTables['en']?[key] ?? key;
  if (vars != null) {
    vars.forEach((k, v) {
      s = s.replaceAll('{$k}', '$v');
    });
  }
  return s;
}

const langList = [
  ['en', 'English'],
  ['zh', '中文（普通话）'],
  ['hi', 'हिन्दी'],
  ['es', 'Español'],
  ['ar', 'العربية'],
  ['fr', 'Français'],
  ['bn', 'বাংলা'],
  ['pt', 'Português'],
  ['id', 'Bahasa Indonesia'],
  ['ur', 'اردو'],
  ['ru', 'Русский'],
  ['de', 'Deutsch'],
  ['ja', '日本語'],
  ['pcm', 'Naijá (Pidgin)'],
  ['arz', 'مصري'],
  ['mr', 'मराठी'],
  ['vi', 'Tiếng Việt'],
  ['te', 'తెలుగు'],
  ['sw', 'Kiswahili'],
  ['ha', 'Hausa'],
  ['tr', 'Türkçe'],
  ['pnb', 'پنجابی'],
  ['tl', 'Tagalog'],
  ['ta', 'தமிழ்'],
  ['yue', '粵語（廣東話）'],
];

/// Best match for the device language.
String detectLang(String deviceLocale) {
  final p = deviceLocale.toLowerCase();
  if (p.startsWith('zh-hk') || p.startsWith('zh-mo') || p.startsWith('yue')) return 'yue';
  if (p.startsWith('ar-eg')) return 'arz';
  if (p.startsWith('pa-pk') || p.startsWith('pnb') || p.startsWith('pa-arab')) return 'pnb';
  if (p.startsWith('fil') || p.startsWith('tl')) return 'tl';
  if (p.startsWith('en-ng') || p.startsWith('pcm')) return 'pcm';
  final base = p.split('-')[0];
  if (kTables.containsKey(base)) return base;
  return 'en';
}
