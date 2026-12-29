import { AppLanguage } from '../data/models/domain';

export interface LanguageOption {
  code: AppLanguage;
  displayName: string;
  nativeName: string;
  bcp47: string;
}

export const APP_LANGUAGES: LanguageOption[] = [
  { code: 'en', displayName: 'English', nativeName: 'English', bcp47: 'en-IN' },
  { code: 'hi', displayName: 'Hindi', nativeName: 'हिन्दी', bcp47: 'hi-IN' },
  { code: 'mr', displayName: 'Marathi', nativeName: 'मराठी', bcp47: 'mr-IN' },
];

export interface BatchCheckStrings {
  appName: string;
  appSubtitle: string;
  offlineBadge: string;
  onlineBadge: string;
  scanMedicine: string;
  scanMedicineDesc: string;
  manualSearch: string;
  alertDatabase: string;
  holdRecords: string;
  scanHistory: string;
  dbManagement: string;
  settings: string;
  statAlerts: string;
  statScanned: string;
  statFlagged: string;
  statHoldLog: string;
  tryDemoTitle: string;
  tryDemoSubtitle: string;
  homeDisclaimer: string;
  back: string;
  // Result 1: MATCH
  matchTitle: string;
  matchSubtitle: string;
  matchInstruction: string;
  demoAlertBanner: string;
  officialAlertBanner: string;
  ttsMatch: string;
  // Result 2: NEAR MATCH
  nearMatchTitle: string;
  nearMatchSubtitle: string;
  nearMatchInstruction: string;
  ttsNearMatch: string;
  // Result 3: NOT LISTED
  notListedTitle: string;
  notListedSubtitle: string;
  notListedWarningHeadline: string;
  notListedWarningBody: string;
  ttsNotListed: string;
  // Result actions & labels
  addToHoldLog: string;
  addedToHoldLog: string;
  scanNextMedicine: string;
  viewAlertDetails: string;
  viewDatabaseInfo: string;
  listenAlert: string;
  stopAudio: string;
  scannedDetailsLabel: string;
  matchedAlertLabel: string;
  possibleMatchLabel: string;
  differencesLabel: string;
  fieldComparisonLabel: string;
  // Common labels
  batchNumberLabel: string;
  medicineNameLabel: string;
  strengthLabel: string;
  manufacturerLabel: string;
  mfgDateLabel: string;
  expiryDateLabel: string;
  alertTypeLabel: string;
  alertMonthLabel: string;
  sourceRefLabel: string;
  verifyBatchButton: string;
  confirmEditTitle: string;
  manualEntryTitle: string;
  // Hold statuses
  statusOnHold: string;
  statusReported: string;
  statusReleased: string;
  // History filters
  filterAll: string;
  clearHistory: string;
  // Settings
  languageTitle: string;
  autoAudioTitle: string;
  autoAudioDesc: string;
  testAudioButton: string;
  aboutTitle: string;
  // Nav tabs
  navHome: string;
  navSearch: string;
  navScan: string;
  navHold: string;
  navMore: string;
}

/**
 * Exact translations ported from Android LocalizedStrings.kt.
 * Critical safety warnings are preserved verbatim without machine-translation drift.
 */
const english: BatchCheckStrings = {
  appName: 'BatchCheck',
  appSubtitle: 'Offline Medicine Batch Alert Checker',
  offlineBadge: 'OFFLINE',
  onlineBadge: 'READY OFFLINE',
  scanMedicine: 'SCAN MEDICINE',
  scanMedicineDesc: 'Scan a medicine pack to check its batch against stored quality alerts.',
  manualSearch: 'Search Medicine Manually',
  alertDatabase: 'Browse Alert Database',
  holdRecords: 'Hold / Quarantine Records',
  scanHistory: 'Scan History',
  dbManagement: 'Database Management',
  settings: 'Settings',
  statAlerts: 'Alert Records',
  statScanned: 'Scanned',
  statFlagged: 'Flagged',
  statHoldLog: 'In Hold Log',
  tryDemoTitle: 'TRY DEMO SCENARIOS',
  tryDemoSubtitle: 'Synthetic test inputs run through the real local database & matching engine.',
  homeDisclaimer:
    'NOT LISTED does not mean SAFE. This app only checks the alerts available in its locally stored database.',
  back: 'Back',
  matchTitle: 'MATCH FOUND',
  matchSubtitle: 'Flagged failing batch detected.',
  matchInstruction:
    'DO NOT DISPENSE. Keep the stock aside and report it according to the appropriate procedure.',
  demoAlertBanner: 'DEMO ALERT – SYNTHETIC DATA ONLY. NOT AN OFFICIAL GOVERNMENT RECORD.',
  officialAlertBanner: 'VERIFIED OFFICIAL RECORD',
  ttsMatch: 'Warning. A flagged medicine batch has been detected. Do not dispense.',
  nearMatchTitle: 'NEAR MATCH – MANUAL VERIFICATION REQUIRED',
  nearMatchSubtitle:
    'This medicine appears similar to a flagged batch, but some details differ or could not be confirmed.',
  nearMatchInstruction:
    'Hold the medicine and manually compare its label details with the alert record.',
  ttsNearMatch:
    'Caution. This medicine looks similar to a flagged batch. Hold the medicine and verify the label manually.',
  notListedTitle: 'NOT LISTED',
  notListedSubtitle: 'No matching batch was found in the alert database stored on this device.',
  notListedWarningHeadline: 'NOT LISTED DOES NOT MEAN SAFE.',
  notListedWarningBody:
    "Official alerts only cover tested and reported samples. Unlisted batches may still be substandard, or this device's database may need updating.",
  ttsNotListed: 'Batch not listed in the local alert database. Not listed does not mean safe.',
  addToHoldLog: 'Add to Hold Log',
  addedToHoldLog: 'Saved to Hold Log',
  scanNextMedicine: 'Scan Next Medicine',
  viewAlertDetails: 'View Alert Details',
  viewDatabaseInfo: 'View Database Information',
  listenAlert: 'Play Audio Alert',
  stopAudio: 'Stop Audio',
  scannedDetailsLabel: 'Scanned Medicine Details',
  matchedAlertLabel: 'Flagged Alert Record',
  possibleMatchLabel: 'Possible Matching Alert',
  differencesLabel: 'Differences Detected',
  fieldComparisonLabel: 'Detail-by-Detail Comparison',
  batchNumberLabel: 'Batch Number',
  medicineNameLabel: 'Medicine Name',
  strengthLabel: 'Strength',
  manufacturerLabel: 'Manufacturer',
  mfgDateLabel: 'MFG Date',
  expiryDateLabel: 'Expiry Date',
  alertTypeLabel: 'Alert Type',
  alertMonthLabel: 'Alert Month',
  sourceRefLabel: 'Source Reference',
  verifyBatchButton: 'Verify Batch Offline',
  confirmEditTitle: 'Confirm & Edit Details',
  manualEntryTitle: 'Manual Batch Check',
  statusOnHold: 'On Hold',
  statusReported: 'Reported',
  statusReleased: 'Released After Verification',
  filterAll: 'All',
  clearHistory: 'Clear History',
  languageTitle: 'Preferred Language',
  autoAudioTitle: 'Automatic Audio Warnings',
  autoAudioDesc: 'Speak warning automatically when a MATCH is found.',
  testAudioButton: 'Test Audio Alert',
  aboutTitle: 'About BatchCheck',
  navHome: 'Home',
  navSearch: 'Search',
  navScan: 'Scan',
  navHold: 'Hold',
  navMore: 'More',
};

const hindi: BatchCheckStrings = {
  appName: 'BatchCheck',
  appSubtitle: 'ऑफ़लाइन दवा बैच अलर्ट चेकर',
  offlineBadge: 'ऑफ़लाइन',
  onlineBadge: 'ऑफ़लाइन तैयार',
  scanMedicine: 'दवा स्कैन करें',
  scanMedicineDesc: 'संग्रहित गुणवत्ता अलर्ट से बैच जांचने के लिए दवा पैक स्कैन करें।',
  manualSearch: 'मैन्युअल दवा खोजें',
  alertDatabase: 'अलर्ट डेटाबेस देखें',
  holdRecords: 'होल्ड / क्वारंटाइन रिकॉर्ड',
  scanHistory: 'स्कैन इतिहास',
  dbManagement: 'डेटाबेस प्रबंधन',
  settings: 'सेटिंग्स',
  statAlerts: 'अलर्ट रिकॉर्ड',
  statScanned: 'स्कैन की गईं',
  statFlagged: 'चिह्नित',
  statHoldLog: 'होल्ड लॉग',
  tryDemoTitle: 'डेमो परिदृश्य आज़माएं',
  tryDemoSubtitle: 'सिंथेटिक टेस्ट इनपुट जो वास्तविक लोकल डेटाबेस और मैचिंग इंजन का उपयोग करते हैं।',
  homeDisclaimer:
    'सूची में नहीं (NOT LISTED) का अर्थ सुरक्षित नहीं है। यह ऐप केवल डिवाइस पर संग्रहित अलर्ट की जांच करता है।',
  back: 'वापस',
  matchTitle: 'मिलान पाया गया (MATCH FOUND)',
  matchSubtitle: 'चिह्नित विफल बैच पाया गया है।',
  matchInstruction: 'वितरित न करें। स्टॉक को अलग रखें और उचित प्रक्रिया के अनुसार रिपोर्ट करें।',
  demoAlertBanner: 'डेमो अलर्ट – केवल सिंथेटिक डेटा। यह आधिकारिक सरकारी रिकॉर्ड नहीं है।',
  officialAlertBanner: 'सत्यापित आधिकारिक रिकॉर्ड',
  ttsMatch: 'चेतावनी। इस दवा का बैच गुणवत्ता अलर्ट में पाया गया है। इसे वितरित न करें।',
  nearMatchTitle: 'निकट मिलान – मैन्युअल सत्यापन आवश्यक',
  nearMatchSubtitle:
    'यह दवा किसी चिह्नित बैच के समान दिखती है, लेकिन कुछ विवरण भिन्न हैं या पुष्टि नहीं हो सकी।',
  nearMatchInstruction: 'दवा को रोकें और इसके लेबल विवरण की अलर्ट रिकॉर्ड से मैन्युअल रूप से तुलना करें।',
  ttsNearMatch:
    'सावधान। यह दवा एक चिह्नित बैच के समान दिखती है। कृपया इसे अलग रखें और लेबल की मैन्युअल जांच करें।',
  notListedTitle: 'सूची में नहीं (NOT LISTED)',
  notListedSubtitle: 'इस डिवाइस पर संग्रहित अलर्ट डेटाबेस में कोई मेल खाने वाला बैच नहीं मिला।',
  notListedWarningHeadline: 'सूची में नहीं का अर्थ सुरक्षित नहीं है।',
  notListedWarningBody:
    'आधिकारिक अलर्ट केवल परीक्षित और रिपोर्ट किए गए नमूनों को कवर करते हैं। असूचीबद्ध बैच भी घटिया हो सकते हैं, या इस डिवाइस के डेटाबेस को अपडेट करने की आवश्यकता हो सकती है।',
  ttsNotListed:
    'यह बैच स्थानीय अलर्ट डेटाबेस में सूचीबद्ध नहीं है। सूची में न होने का मतलब सुरक्षित नहीं है।',
  addToHoldLog: 'होल्ड लॉग में जोड़ें',
  addedToHoldLog: 'होल्ड लॉग में सहेजा गया',
  scanNextMedicine: 'अगली दवा स्कैन करें',
  viewAlertDetails: 'अलर्ट विवरण देखें',
  viewDatabaseInfo: 'डेटाबेस जानकारी देखें',
  listenAlert: 'ऑडियो चेतावनी सुनें',
  stopAudio: 'ऑडियो रोकें',
  scannedDetailsLabel: 'स्कैन की गई दवा का विवरण',
  matchedAlertLabel: 'चिह्नित अलर्ट रिकॉर्ड',
  possibleMatchLabel: 'संभावित मेल खाने वाला अलर्ट',
  differencesLabel: 'पाए गए अंतर',
  fieldComparisonLabel: 'विवरण तुलना',
  batchNumberLabel: 'बैच नंबर',
  medicineNameLabel: 'दवा का नाम',
  strengthLabel: 'शक्ति (Strength)',
  manufacturerLabel: 'निर्माता',
  mfgDateLabel: 'निर्माण तिथि (MFG)',
  expiryDateLabel: 'समाप्ति तिथि (EXP)',
  alertTypeLabel: 'अलर्ट प्रकार',
  alertMonthLabel: 'अलर्ट माह',
  sourceRefLabel: 'स्रोत संदर्भ',
  verifyBatchButton: 'ऑफ़लाइन बैच जांचें',
  confirmEditTitle: 'विवरण की पुष्टि और संपादन करें',
  manualEntryTitle: 'मैन्युअल बैच जांच',
  statusOnHold: 'होल्ड पर',
  statusReported: 'रिपोर्ट किया गया',
  statusReleased: 'सत्यापन के बाद छोड़ा गया',
  filterAll: 'सभी',
  clearHistory: 'इतिहास साफ करें',
  languageTitle: 'पसंदीदा भाषा',
  autoAudioTitle: 'स्वचालित ऑडियो चेतावनी',
  autoAudioDesc: 'MATCH मिलने पर अपने-आप चेतावनी बोलें।',
  testAudioButton: 'ऑडियो अलर्ट जांचें',
  aboutTitle: 'BatchCheck के बारे में',
  navHome: 'होम',
  navSearch: 'खोजें',
  navScan: 'स्कैन',
  navHold: 'होल्ड',
  navMore: 'अधिक',
};

const marathi: BatchCheckStrings = {
  appName: 'BatchCheck',
  appSubtitle: 'ऑफलाइन औषध बॅच अलर्ट चेकर',
  offlineBadge: 'ऑफलाइन',
  onlineBadge: 'ऑफलाइन तयार',
  scanMedicine: 'औषध स्कॅन करा',
  scanMedicineDesc: 'साठवलेल्या गुणवत्ता अलर्टविरुद्ध बॅच तपासण्यासाठी औषधाचा पॅक स्कॅन करा.',
  manualSearch: 'औषध मॅन्युअली शोधा',
  alertDatabase: 'अलर्ट डेटाबेस पहा',
  holdRecords: 'होल्ड / क्वारंटाइन नोंदी',
  scanHistory: 'स्कॅन इतिहास',
  dbManagement: 'डेटाबेस व्यवस्थापन',
  settings: 'सेटिंग्ज',
  statAlerts: 'अलर्ट नोंदी',
  statScanned: 'स्कॅन केलेली',
  statFlagged: 'चिन्हांकित',
  statHoldLog: 'होल्ड लॉग',
  tryDemoTitle: 'डेमो उदाहरणे वापरा',
  tryDemoSubtitle: 'खऱ्या लोकल डेटाबेस आणि मॅचिंग इंजिनद्वारे चालणारी सिंथेटिक उदाहरणे.',
  homeDisclaimer:
    'यादीत नाही (NOT LISTED) म्हणजे सुरक्षित असे नाही. हे अॅप फक्त या डिव्हाइसवर साठवलेल्या अलर्टची तपासणी करते.',
  back: 'मागे',
  matchTitle: 'जुळणी आढळली (MATCH FOUND)',
  matchSubtitle: 'चिन्हांकित निकृष्ट बॅच आढळला आहे.',
  matchInstruction: 'वितरित करू नका. हा साठा बाजूला ठेवा आणि योग्य प्रक्रियेनुसार तक्रार नोंदवा.',
  demoAlertBanner: 'डेमो अलर्ट – केवळ सिंथेटिक डेटा. ही अधिकृत सरकारी नोंद नाही.',
  officialAlertBanner: 'सत्यापित अधिकृत नोंद',
  ttsMatch: 'सावधान. या औषधाचा बॅच गुणवत्ता अलर्टमध्ये आढळला आहे. हे औषध वितरित करू नका.',
  nearMatchTitle: 'जवळची जुळणी – मॅन्युअल तपासणी आवश्यक',
  nearMatchSubtitle:
    'हे औषध चिन्हांकित बॅचसारखे दिसते, परंतु काही तपशील वेगळे आहेत किंवा निश्चित होऊ शकले नाहीत.',
  nearMatchInstruction: 'औषध बाजूला ठेवा आणि त्याच्या लेबलवरील तपशीलांची अलर्ट नोंदीशी हाताने तुलना करा.',
  ttsNearMatch:
    'सावधान. हे औषध चिन्हांकित बॅचसारखे दिसते. कृपया औषध बाजूला ठेवून लेबलची मॅन्युअल तपासणी करा.',
  notListedTitle: 'यादीत नाही (NOT LISTED)',
  notListedSubtitle: 'या डिव्हाइसवर साठवलेल्या अलर्ट डेटाबेसमध्ये कोणताही जुळणारा बॅच आढळला नाही.',
  notListedWarningHeadline: 'यादीत नाही म्हणजे सुरक्षित असे नाही.',
  notListedWarningBody:
    'अधिकृत अलर्ट केवळ तपासलेल्या आणि नोंदवलेल्या नमुन्यांचा समावेश करतात. यादीत नसलेले बॅच देखील निकृष्ट असू शकतात किंवा डेटाबेस अपडेट करण्याची आवश्यकता असू शकते.',
  ttsNotListed: 'हा बॅच स्थानिक अलर्ट डेटाबेसमध्ये आढळला नाही. यादीत नाही म्हणजे सुरक्षित असे नाही.',
  addToHoldLog: 'होल्ड लॉगमध्ये जोडा',
  addedToHoldLog: 'होल्ड लॉगमध्ये जतन केले',
  scanNextMedicine: 'पुढील औषध स्कॅन करा',
  viewAlertDetails: 'अलर्ट तपशील पहा',
  viewDatabaseInfo: 'डेटाबेस माहिती पहा',
  listenAlert: 'ऑडिओ इशारा ऐका',
  stopAudio: 'ऑडिओ थांबवा',
  scannedDetailsLabel: 'स्कॅन केलेल्या औषधाचे तपशील',
  matchedAlertLabel: 'चिन्हांकित अलर्ट नोंद',
  possibleMatchLabel: 'संभाव्य जुळणारा अलर्ट',
  differencesLabel: 'आढळलेले फरक',
  fieldComparisonLabel: 'तपशील तुलना',
  batchNumberLabel: 'बॅच क्रमांक',
  medicineNameLabel: 'औषधाचे नाव',
  strengthLabel: 'क्षमता (Strength)',
  manufacturerLabel: 'उत्पादक',
  mfgDateLabel: 'उत्पादन तारीख (MFG)',
  expiryDateLabel: 'कालबाह्यता तारीख (EXP)',
  alertTypeLabel: 'अलर्ट प्रकार',
  alertMonthLabel: 'अलर्ट महिना',
  sourceRefLabel: 'स्रोत संदर्भ',
  verifyBatchButton: 'बॅच ऑफलाइन तपासा',
  confirmEditTitle: 'तपशील तपासा आणि संपादित करा',
  manualEntryTitle: 'मॅन्युअल बॅच तपासणी',
  statusOnHold: 'होल्डवर',
  statusReported: 'नोंदवले गेले',
  statusReleased: 'पडताळणीनंतर सोडले',
  filterAll: 'सर्व',
  clearHistory: 'इतिहास पुसा',
  languageTitle: 'पसंतीची भाषा',
  autoAudioTitle: 'स्वयंचलित ऑडिओ इशारा',
  autoAudioDesc: 'MATCH आढळल्यास आपोआप इशारा ऐकवा.',
  testAudioButton: 'ऑडिओ इशारा तपासा',
  aboutTitle: 'BatchCheck बद्दल',
  navHome: 'होम',
  navSearch: 'शोधा',
  navScan: 'स्कॅन',
  navHold: 'होल्ड',
  navMore: 'अधिक',
};

export const LOCALIZED_STRINGS: Record<AppLanguage, BatchCheckStrings> = {
  en: english,
  hi: hindi,
  mr: marathi,
};

export function getStrings(language: AppLanguage): BatchCheckStrings {
  return LOCALIZED_STRINGS[language] ?? english;
}
