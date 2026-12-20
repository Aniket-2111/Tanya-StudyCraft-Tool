import type { LanguageCode } from './types';

export interface TranslationDictionary {
  appName: string;
  tagline: string;
  privacyBadge: string;
  nav: {
    home: string;
    dashboard: string;
    tutor: string;
    notes: string;
    pdf: string;
    subjects: string;
    planner: string;
    quizzes: string;
    flashcards: string;
    rooms: string;
    shared: string;
    tools: string;
    settings: string;
    privacy: string;
    about: string;
  };
  common: {
    save: string;
    saved: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    add: string;
    search: string;
    filter: string;
    export: string;
    import: string;
    share: string;
    close: string;
    confirm: string;
    back: string;
    next: string;
    loading: string;
    empty: string;
    reset: string;
    download: string;
    copy: string;
    copied: string;
    optional: string;
    localOnly: string;
    all: string;
    noAccountRequired: string;
    darkMode: string;
    lightMode: string;
  };
  home: {
    heroTitle: string;
    heroSubtitle: string;
    openDashboard: string;
    openNotes: string;
    openPdf: string;
    openTools: string;
    noLoginTitle: string;
    noLoginDesc: string;
  };
  dashboard: {
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    dailyTarget: string;
    streakDays: string;
    weeklyProgress: string;
    recentNotes: string;
    recentDocuments: string;
    todaysTasks: string;
    upcomingExams: string;
    revisionReminders: string;
    startTimer: string;
    quickAiTutor: string;
    sharedResources: string;
    noDataYet: string;
  };
  tutor: {
    title: string;
    subtitle: string;
    consentTitle: string;
    consentBody: string;
    consentAccept: string;
    unconfiguredTitle: string;
    unconfiguredBody: string;
    askButton: string;
    placeholder: string;
    contextLabel: string;
  };
  privacy: {
    title: string;
    localWarning: string;
    exportBackup: string;
    restoreBackup: string;
    clearAllData: string;
    storageUsage: string;
  };
}

const en: TranslationDictionary = {
  appName: 'STUDYCRAFT',
  tagline: 'Free, privacy-first, local-first learning workspace',
  privacyBadge: '100% Local-First • No Account Required',
  nav: {
    home: 'Home',
    dashboard: 'Dashboard',
    tutor: 'AI Tutor',
    notes: 'My Notes',
    pdf: 'PDF Studio',
    subjects: 'My Subjects',
    planner: 'Study Planner',
    quizzes: 'Quizzes',
    flashcards: 'Flashcards',
    rooms: 'Study Rooms',
    shared: 'Shared Resources',
    tools: 'Student Tools',
    settings: 'Settings',
    privacy: 'Privacy & Data',
    about: 'About StudyCraft',
  },
  common: {
    save: 'Save',
    saved: 'Saved locally',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    create: 'Create',
    add: 'Add',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    import: 'Import',
    share: 'Share',
    close: 'Close',
    confirm: 'Confirm',
    back: 'Back',
    next: 'Next',
    loading: 'Loading...',
    empty: 'Nothing here yet',
    reset: 'Reset',
    download: 'Download',
    copy: 'Copy',
    copied: 'Copied',
    optional: 'Optional',
    localOnly: 'Stored locally on this device',
    all: 'All',
    noAccountRequired: 'No signup or login required',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
  },
  home: {
    heroTitle: 'Study Smarter. Keep Everything Yours.',
    heroSubtitle:
      'A free, privacy-first study platform for school, college, and exam prep. Notes, PDFs, quizzes, flashcards, planners, and tools — all stored locally on your device without mandatory accounts.',
    openDashboard: 'Open Dashboard',
    openNotes: 'Start Writing Notes',
    openPdf: 'Open PDF Studio',
    openTools: 'Explore Tools',
    noLoginTitle: 'No login. No ads. No student database.',
    noLoginDesc:
      'Your notes, PDFs, quizzes, flashcards, and study schedules stay directly in your browser or Android device. Share packs with friends via files, WhatsApp, or QR codes.',
  },
  dashboard: {
    greetingMorning: 'Good morning',
    greetingAfternoon: 'Good afternoon',
    greetingEvening: 'Good evening',
    dailyTarget: 'Daily Study Target',
    streakDays: 'Study Streak',
    weeklyProgress: 'Weekly Progress',
    recentNotes: 'Recent Notes',
    recentDocuments: 'Recent Documents',
    todaysTasks: "Today's Tasks",
    upcomingExams: 'Upcoming Exams',
    revisionReminders: 'Revision Reminders',
    startTimer: 'Start Timer',
    quickAiTutor: 'Ask AI Tutor',
    sharedResources: 'Shared Resources',
    noDataYet: 'Start studying to see your real progress here.',
  },
  tutor: {
    title: 'Optional AI Study Tutor',
    subtitle: 'Ask questions, simplify chapters, summarize notes, or generate practice quizzes.',
    consentTitle: 'External AI Processing Notice',
    consentBody:
      'When you submit a request, only the prompt and any text snippet you choose to attach are sent through the optional serverless API route to the configured AI provider. StudyCraft does not store your prompts or documents on a server.',
    consentAccept: 'I understand — allow this request',
    unconfiguredTitle: 'AI Provider Not Configured',
    unconfiguredBody:
      'The project owner has not configured an AI API key yet. All offline StudyCraft features (Notes, PDF Studio, Quizzes, Flashcards, Planner, Tools) remain fully available.',
    askButton: 'Send to AI Tutor',
    placeholder: 'Ask a question, paste a paragraph, or describe a topic you find hard...',
    contextLabel: 'Optional text context (from notes or PDF)',
  },
  privacy: {
    title: 'Privacy & Local Data Management',
    localWarning:
      'Your personal study data lives only on this device. Clearing browser data, uninstalling the app, or losing your device without a backup can permanently erase your notes and progress.',
    exportBackup: 'Export Full Backup',
    restoreBackup: 'Restore from Backup',
    clearAllData: 'Clear All Local Data',
    storageUsage: 'Device Storage Usage',
  },
};

const hi: TranslationDictionary = {
  appName: 'STUDYCRAFT',
  tagline: 'मुफ़्त, गोपनीयता-प्रथम, लोकल-फर्स्ट अध्ययन मंच',
  privacyBadge: '100% लोकल-फर्स्ट • कोई खाता ज़रूरी नहीं',
  nav: {
    home: 'होम',
    dashboard: 'डैशबोर्ड',
    tutor: 'AI ट्यूटर',
    notes: 'मेरे नोट्स',
    pdf: 'PDF स्टूडियो',
    subjects: 'मेरे विषय',
    planner: 'अध्ययन योजना',
    quizzes: 'क्विज़',
    flashcards: 'फ़्लैशकार्ड',
    rooms: 'स्टडी रूम',
    shared: 'साझा संसाधन',
    tools: 'छात्र टूल्स',
    settings: 'सेटिंग्स',
    privacy: 'गोपनीयता व डेटा',
    about: 'StudyCraft के बारे में',
  },
  common: {
    save: 'सहेजें',
    saved: 'डिवाइस पर सहेजा गया',
    cancel: 'रद्द करें',
    delete: 'हटाएं',
    edit: 'संपादित करें',
    create: 'बनाएं',
    add: 'जोड़ें',
    search: 'खोजें',
    filter: 'फ़िल्टर',
    export: 'निर्यात',
    import: 'आयात',
    share: 'साझा करें',
    close: 'बंद करें',
    confirm: 'पुष्टि करें',
    back: 'पीछे',
    next: 'आगे',
    loading: 'लोड हो रहा है...',
    empty: 'यहाँ अभी कुछ नहीं है',
    reset: 'रीसेट',
    download: 'डाउनलोड',
    copy: 'कॉपी',
    copied: 'कॉपी हो गया',
    optional: 'वैकल्पिक',
    localOnly: 'केवल इस डिवाइस पर संग्रहित',
    all: 'सभी',
    noAccountRequired: 'साइनअप या लॉगिन आवश्यक नहीं',
    darkMode: 'डार्क मोड',
    lightMode: 'लाइट मोड',
  },
  home: {
    heroTitle: 'समझदारी से पढ़ें। अपना डेटा अपने पास रखें।',
    heroSubtitle:
      'स्कूल, कॉलेज और प्रतियोगी परीक्षाओं के लिए एक मुफ़्त और सुरक्षित अध्ययन मंच। नोट्स, PDF, क्विज़, फ़्लैशकार्ड, प्लानर और टूल्स — सब आपके डिवाइस पर।',
    openDashboard: 'डैशबोर्ड खोलें',
    openNotes: 'नोट्स लिखना शुरू करें',
    openPdf: 'PDF स्टूडियो खोलें',
    openTools: 'टूल्स देखें',
    noLoginTitle: 'कोई लॉगिन नहीं। कोई विज्ञापन नहीं। कोई डेटाबेस नहीं।',
    noLoginDesc:
      'आपके नोट्स, PDF, क्विज़, फ़्लैशकार्ड और टाइमटेबल सीधे आपके ब्राउज़र या एंड्रॉइड डिवाइस पर रहते हैं। दोस्तों के साथ फ़ाइल, व्हाट्सएप या QR से साझा करें।',
  },
  dashboard: {
    greetingMorning: 'सुप्रभात',
    greetingAfternoon: 'नमस्कार',
    greetingEvening: 'शुभ संध्या',
    dailyTarget: 'दैनिक अध्ययन लक्ष्य',
    streakDays: 'अध्ययन स्ट्रीक',
    weeklyProgress: 'साप्ताहिक प्रगति',
    recentNotes: 'हाल के नोट्स',
    recentDocuments: 'हाल के दस्तावेज़',
    todaysTasks: 'आज के कार्य',
    upcomingExams: 'आगामी परीक्षाएं',
    revisionReminders: 'रिवीज़न अनुस्मारक',
    startTimer: 'टाइमर शुरू करें',
    quickAiTutor: 'AI ट्यूटर से पूछें',
    sharedResources: 'साझा संसाधन',
    noDataYet: 'अपनी वास्तविक प्रगति देखने के लिए पढ़ाई शुरू करें।',
  },
  tutor: {
    title: 'वैकल्पिक AI स्टडी ट्यूटर',
    subtitle: 'प्रश्न पूछें, अध्याय सरल भाषा में समझें, सारांश बनाएं या अभ्यास क्विज़ तैयार करें।',
    consentTitle: 'बाहरी AI प्रोसेसिंग सूचना',
    consentBody:
      'जब आप अनुरोध भेजते हैं, तो केवल आपका प्रश्न और चुना गया टेक्स्ट ही वैकल्पिक सर्वरलेस API के माध्यम से AI प्रदाता को भेजा जाता है। StudyCraft सर्वर पर आपका डेटा सहेजा नहीं जाता।',
    consentAccept: 'मैं समझता/समझती हूँ — अनुरोध भेजें',
    unconfiguredTitle: 'AI प्रदाता कॉन्फ़िगर नहीं है',
    unconfiguredBody:
      'प्रोजेक्ट ओनर ने अभी AI API कुंजी सेट नहीं की है। StudyCraft के सभी ऑफ़लाइन फ़ीचर पूरी तरह काम करते हैं।',
    askButton: 'AI ट्यूटर को भेजें',
    placeholder: 'अपना प्रश्न पूछें या किसी कठिन विषय को लिखें...',
    contextLabel: 'वैकल्पिक टेक्स्ट संदर्भ (नोट्स या PDF से)',
  },
  privacy: {
    title: 'गोपनीयता और लोकल डेटा प्रबंधन',
    localWarning:
      'आपका व्यक्तिगत अध्ययन डेटा केवल इस डिवाइस पर रहता है। बैकअप के बिना ब्राउज़र डेटा साफ़ करने या ऐप हटाने पर डेटा स्थायी रूप से खो सकता है।',
    exportBackup: 'पूरा बैकअप निर्यात करें',
    restoreBackup: 'बैकअप से पुनर्स्थापित करें',
    clearAllData: 'सारा लोकल डेटा हटाएं',
    storageUsage: 'डिवाइस स्टोरेज उपयोग',
  },
};

const mr: TranslationDictionary = {
  appName: 'STUDYCRAFT',
  tagline: 'मोफत, गोपनीयता-प्रथम, लोकल-फर्स्ट अभ्यास मंच',
  privacyBadge: '100% लोकल-फर्स्ट • खात्याची गरज नाही',
  nav: {
    home: 'होम',
    dashboard: 'डॅशबोर्ड',
    tutor: 'AI ट्यूटर',
    notes: 'माझ्या नोट्स',
    pdf: 'PDF स्टुडिओ',
    subjects: 'माझे विषय',
    planner: 'अभ्यास नियोजन',
    quizzes: 'क्विझ',
    flashcards: 'फ्लॅशकार्ड्स',
    rooms: 'स्टडी रूम्स',
    shared: 'सामायिक साहित्य',
    tools: 'विद्यार्थी टूल्स',
    settings: 'सेटिंग्ज',
    privacy: 'गोपनीयता व डेटा',
    about: 'StudyCraft बद्दल',
  },
  common: {
    save: 'जतन करा',
    saved: 'डिव्हाइसवर जतन केले',
    cancel: 'रद्द करा',
    delete: 'हटवा',
    edit: 'संपादित करा',
    create: 'तयार करा',
    add: 'जोडा',
    search: 'शोधा',
    filter: 'फिल्टर',
    export: 'निर्यात',
    import: 'आयात',
    share: 'शेअर करा',
    close: 'बंद करा',
    confirm: 'पुष्टी करा',
    back: 'मागे',
    next: 'पुढे',
    loading: 'लोड होत आहे...',
    empty: 'येथे अद्याप काही नाही',
    reset: 'रीसेट',
    download: 'डाउनलोड',
    copy: 'कॉपी',
    copied: 'कॉपी झाले',
    optional: 'ऐच्छिक',
    localOnly: 'फक्त या डिव्हाइसवर साठवलेले',
    all: 'सर्व',
    noAccountRequired: 'साइनअप किंवा लॉगिन आवश्यक नाही',
    darkMode: 'डार्क मोड',
    lightMode: 'लाइट मोड',
  },
  home: {
    heroTitle: 'हुशारीने अभ्यास करा. तुमचा डेटा तुमचाच ठेवा.',
    heroSubtitle:
      'शाळा, कॉलेज आणि स्पर्धा परीक्षांसाठी मोफत व सुरक्षित अभ्यास मंच. नोट्स, PDF, क्विझ, फ्लॅशकार्ड्स, प्लॅनर आणि टूल्स — सर्व तुमच्या डिव्हाइसवर.',
    openDashboard: 'डॅशबोर्ड उघडा',
    openNotes: 'नोट्स लिहा',
    openPdf: 'PDF स्टुडिओ उघडा',
    openTools: 'टूल्स पहा',
    noLoginTitle: 'लॉगिन नाही. जाहिराती नाहीत. डेटाबेस नाही.',
    noLoginDesc:
      'तुमच्या नोट्स, PDF, क्विझ, फ्लॅशकार्ड्स आणि वेळापत्रक थेट तुमच्या ब्राउझर किंवा अँड्रॉइड डिव्हाइसवर राहतात. मित्रांसोबत फाईल, व्हॉट्सॲप किंवा QR द्वारे शेअर करा.',
  },
  dashboard: {
    greetingMorning: 'सुप्रभात',
    greetingAfternoon: 'नमस्कार',
    greetingEvening: 'शुभ संध्याकाळ',
    dailyTarget: 'दैनंदिन अभ्यास ध्येय',
    streakDays: 'अभ्यास सातत्य',
    weeklyProgress: 'साप्ताहिक प्रगती',
    recentNotes: 'अलीकडील नोट्स',
    recentDocuments: 'अलीकडील दस्तऐवज',
    todaysTasks: 'आजची कामे',
    upcomingExams: 'येणाऱ्या परीक्षा',
    revisionReminders: 'उजळणी आठवण',
    startTimer: 'टायमर सुरू करा',
    quickAiTutor: 'AI ट्यूटरला विचारा',
    sharedResources: 'सामायिक साहित्य',
    noDataYet: 'तुमची खरी प्रगती पाहण्यासाठी अभ्यास सुरू करा.',
  },
  tutor: {
    title: 'ऐच्छिक AI स्टडी ट्यूटर',
    subtitle: 'प्रश्न विचारा, धडे सोप्या भाषेत समजून घ्या, सारांश काढा किंवा सराव क्विझ तयार करा.',
    consentTitle: 'बाह्य AI प्रक्रिया सूचना',
    consentBody:
      'तुम्ही विनंती पाठवल्यावर फक्त तुमचा प्रश्न आणि निवडलेला मजकूर ऐच्छिक सर्व्हरलेस API द्वारे AI प्रदात्याकडे पाठवला जातो. StudyCraft सर्व्हरवर तुमचा डेटा साठवला जात नाही.',
    consentAccept: 'मला समजले — ही विनंती पाठवा',
    unconfiguredTitle: 'AI प्रदाता कॉन्फिगर केलेला नाही',
    unconfiguredBody:
      'प्रकल्प मालकाने अद्याप AI API की सेट केलेली नाही. StudyCraft ची सर्व ऑफलाइन वैशिष्ट्ये पूर्णपणे चालू आहेत.',
    askButton: 'AI ट्यूटरकडे पाठवा',
    placeholder: 'तुमचा प्रश्न विचारा किंवा एखादा कठीण विषय लिहा...',
    contextLabel: 'ऐच्छिक मजकूर संदर्भ (नोट्स किंवा PDF मधून)',
  },
  privacy: {
    title: 'गोपनीयता आणि लोकल डेटा व्यवस्थापन',
    localWarning:
      'तुमचा वैयक्तिक अभ्यास डेटा फक्त या डिव्हाइसवर राहतो. बॅकअपशिवाय ब्राउझर डेटा साफ केल्यास किंवा ॲप अनइंस्टॉल केल्यास डेटा कायमचा जाऊ शकतो.',
    exportBackup: 'संपूर्ण बॅकअप निर्यात करा',
    restoreBackup: 'बॅकअपमधून पुनर्संचयित करा',
    clearAllData: 'सर्व लोकल डेटा हटवा',
    storageUsage: 'डिव्हाइस स्टोरेज वापर',
  },
};

const dictionaries: Record<LanguageCode, TranslationDictionary> = {
  en,
  hi,
  mr,
};

/**
 * Extensible language registration so new locales can be added without modifying consumers.
 */
export function registerLanguage(code: string, dict: TranslationDictionary): void {
  (dictionaries as Record<string, TranslationDictionary>)[code] = dict;
}

export function getTranslations(language: LanguageCode): TranslationDictionary {
  return dictionaries[language] ?? dictionaries.en;
}
