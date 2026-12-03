import type { Language, NavSection, WeightUnit } from '../types/jewellery';

export interface TranslationStrings {
  appName: string;
  appTagline: string;
  offlineBadge: string;
  onlineBadge: string;
  languageLabel: string;
  bangla: string;
  english: string;
  nav: Record<NavSection, string>;
  units: Record<WeightUnit, string>;
  common: {
    save: string;
    saved: string;
    cancel: string;
    edit: string;
    delete: string;
    clear: string;
    copy: string;
    copied: string;
    confirm: string;
    search: string;
    filter: string;
    all: string;
    gold: string;
    silver: string;
    bdt: string;
    perBhori: string;
    perGram: string;
    lastUpdated: string;
    notUpdatedYet: string;
    total: string;
    close: string;
    add: string;
    reset: string;
    loading: string;
    errorTitle: string;
    noData: string;
  };
  dashboard: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    currentGoldPrice: string;
    currentSilverPrice: string;
    goldCalculator: string;
    silverCalculator: string;
    weightConverter: string;
    calculationHistory: string;
    currentGoldStock: string;
    currentSilverStock: string;
    backupRestore: string;
    settings: string;
    setPriceHint: string;
    openModule: string;
    itemsRecorded: string;
    localOnlyNotice: string;
  };
  prices: {
    goldTitle: string;
    goldSubtitle: string;
    silverTitle: string;
    silverSubtitle: string;
    manualSourceNote: string;
    fetchOnlineBtn: string;
    fetchingOnline: string;
    onlineUpdated: string;
    onlineError: string;
    bajusSourceBadge: string;
    editPrice: string;
    enterBhoriPrice: string;
    enterGramPrice: string;
    autoSyncHint: string;
    addCustomSilver: string;
    customGradeNameEn: string;
    customGradeNameBn: string;
    customGradeBadge: string;
    deleteGradeConfirm: string;
    gradeAdded: string;
    priceSaved: string;
    invalidPriceError: string;
  };
  calculator: {
    goldTitle: string;
    silverTitle: string;
    selectGrade: string;
    savedRate: string;
    customBhoriRateLabel: string;
    useSavedRate: string;
    customRateActive: string;
    noRateWarning: string;
    weightInputMode: string;
    singleUnitMode: string;
    traditionalMode: string;
    enterWeight: string;
    estimatedValue: string;
    detailedBreakdown: string;
    finalWeightAllUnits: string;
    saveToHistory: string;
    savedToHistory: string;
    duplicateHistoryInfo: string;
    mathToolsTitle: string;
    weightAddSubTitle: string;
    addWeight: string;
    subtractWeight: string;
    applyWeightResult: string;
    percentageLabel: string;
    extraChargeOrDiscount: string;
    arithmeticTitle: string;
    firstValue: string;
    secondValue: string;
    resultLabel: string;
  };
  converter: {
    title: string;
    subtitle: string;
    rulesTitle: string;
    bidirectionalTab: string;
    allUnitsTab: string;
    gramToTraditionalHint: string;
    traditionalToGramHint: string;
    enterValue: string;
    selectInputUnit: string;
    allUnitsOutput: string;
    traditionalBreakdown: string;
    orCombineUnits: string;
  };
  dollar: {
    title: string;
    rateLabel: string;
    oneDollarEquals: string;
    editRate: string;
    saveRate: string;
    usdInputLabel: string;
    bdtInputLabel: string;
    converterTitle: string;
    tabLabel: string;
  };
  graph: {
    title: string;
    subtitle: string;
    metalLabel: string;
    crudeOil: string;
    currencyLabel: string;
    unitLabel: string;
    rangeLabel: string;
    refreshBtn: string;
    highLabel: string;
    lowLabel: string;
    openLabel: string;
    offlineCacheNotice: string;
    fetchError: string;
    hoverHint: string;
    units: {
      oz: string;
      gram: string;
      kg: string;
      bhori: string;
      barrel: string;
      liter: string;
    };
    ranges: {
      '1d': string;
      '5d': string;
      '1mo': string;
      '6mo': string;
      '1y': string;
    };
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterMetal: string;
    filterDate: string;
    clearAll: string;
    clearAllConfirm: string;
    deleteConfirm: string;
    emptyState: string;
    rateUsed: string;
  };
  stock: {
    title: string;
    subtitle: string;
    manualStockNotice: string;
    totalGoldWeight: string;
    totalSilverWeight: string;
    estimatedGoldValue: string;
    estimatedSilverValue: string;
    goldStockByKarat: string;
    silverStockByGrade: string;
    updateStock: string;
    stockUpdated: string;
  };
  financial: {
    title: string;
    subtitle: string;
    limitationNotice: string;
    totalEstimatedInventory: string;
    goldStockValue: string;
    silverStockValue: string;
    manualExpensesTitle: string;
    addExpense: string;
    expenseTitle: string;
    expenseAmount: string;
    expenseDate: string;
    expenseNote: string;
    totalExpenses: string;
    notesTitle: string;
    notesPlaceholder: string;
    saveNotes: string;
    notesSaved: string;
  };
  backup: {
    title: string;
    subtitle: string;
    noCloudNotice: string;
    exportTitle: string;
    exportDesc: string;
    exportBtn: string;
    exportSuccess: string;
    importTitle: string;
    importDesc: string;
    importBtn: string;
    confirmOverwrite: string;
    restoreSuccess: string;
    invalidFileError: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageSection: string;
    themeSection: string;
    royalGold: string;
    champagneGold: string;
    currencySection: string;
    currencyValue: string;
    defaultUnitSection: string;
    quickShortcuts: string;
    dangerZone: string;
    clearAllLocalData: string;
    clearAllConfirm: string;
    dataCleared: string;
    appInfoTitle: string;
    appInfoDesc: string;
    notebookDisabledInfo: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  bn: {
    appName: 'AURIX Commodity Calculator',
    appTagline: 'গহনা ও কমোডিটি হিসাব ও স্টক ম্যানেজমেন্ট',
    offlineBadge: 'অফলাইন মোড চালু',
    onlineBadge: 'অনলাইন (লোকাল সেভ)',
    languageLabel: 'ভাষা',
    bangla: 'বাংলা',
    english: 'English',
    nav: {
      dashboard: 'হোম ড্যাশবোর্ড',
      'gold-price': 'সোনার দাম',
      'silver-price': 'রুপার দাম',
      'crude-oil-price': 'ক্রুড অয়েলের দাম',
      'market-graph': 'লাইভ গ্রাফ',
      'gold-calculator': 'সোনা ক্যালকুলেটর',
      'silver-calculator': 'রুপা ক্যালকুলেটর',
      receipt: 'রিসিট / স্লিপ তৈরি',
      'ai-bot': 'AI বট (সহকারী)',
      'weight-converter': 'ওজন কনভার্টার',
      history: 'হিসাবের ইতিহাস',
      stock: 'স্টক ব্যবস্থাপনা',
      financial: 'আর্থিক সারসংক্ষেপ',
      backup: 'ব্যাকআপ ও রিস্টোর',
      settings: 'সেটিংস',
      help: 'সহায়িকা (Help)',
    },
    units: {
      bhori: 'ভরি',
      ana: 'আনা',
      roti: 'রতি',
      point: 'পয়েন্ট',
      gram: 'গ্রাম',
    },
    common: {
      save: 'সেভ করুন',
      saved: 'সেভ হয়েছে',
      cancel: 'বাতিল',
      edit: 'এডিট',
      delete: 'মুছুন',
      clear: 'পরিষ্কার করুন',
      copy: 'কপি করুন',
      copied: 'কপি হয়েছে!',
      confirm: 'নিশ্চিত করুন',
      search: 'খুঁজুন',
      filter: 'ফিল্টার',
      all: 'সব',
      gold: 'সোনা',
      silver: 'রুপা',
      bdt: 'টাকা (৳)',
      perBhori: 'প্রতি ভরি',
      perGram: 'প্রতি গ্রাম',
      lastUpdated: 'সর্বশেষ আপডেট',
      notUpdatedYet: 'এখনো দাম সেট করা হয়নি',
      total: 'মোট',
      close: 'বন্ধ করুন',
      add: 'যোগ করুন',
      reset: 'রিসেট',
      loading: 'ডাটা লোড হচ্ছে...',
      errorTitle: 'একটি সমস্যা হয়েছে',
      noData: 'কোনো তথ্য পাওয়া যায়নি',
    },
    dashboard: {
      welcomeTitle: 'স্বাগতম, AURIX Commodity Calculator',
      welcomeSubtitle: 'ইন্টারনেট ও লগইন ছাড়াই আপনার ডিভাইসে নিরাপদ গহনা হিসাব',
      currentGoldPrice: 'বর্তমান সোনার দাম (২২ ক্যারেট)',
      currentSilverPrice: 'বর্তমান রুপার দাম',
      goldCalculator: 'সোনা ক্যালকুলেটর',
      silverCalculator: 'রুপা ক্যালকুলেটর',
      weightConverter: 'ওজন কনভার্টার',
      calculationHistory: 'হিসাবের ইতিহাস',
      currentGoldStock: 'বর্তমান সোনার স্টক',
      currentSilverStock: 'বর্তমান রুপার স্টক',
      backupRestore: 'ব্যাকআপ ও রিস্টোর',
      settings: 'সেটিংস',
      setPriceHint: 'দাম সেট করতে ট্যাপ করুন',
      openModule: 'খুলুন',
      itemsRecorded: 'টি হিসাব সংরক্ষিত',
      localOnlyNotice:
        'আপনার সকল তথ্য শুধু এই ডিভাইসের ব্রাউজার স্টোরেজে (IndexedDB) সেভ থাকে। অন্য ডিভাইসে নিতে ব্যাকআপ ও রিস্টোর ব্যবহার করুন।',
    },
    prices: {
      goldTitle: 'সোনার দাম ব্যবস্থাপনা',
      goldSubtitle: '১ ভরি = ১১.৬৬৪ গ্রাম হিসেবে সঠিক দাম সেট করুন',
      silverTitle: 'রুপার দাম ব্যবস্থাপনা',
      silverSubtitle: 'সাধারণ ও কাস্টম রুপার গ্রেডের দাম পরিচালনা করুন',
      manualSourceNote:
        'উপরের "অনলাইন থেকে সর্বশেষ BAJUS দাম আনুন" বাটনে ক্লিক করলে বাজুসের অফিসিয়াল ওয়েবসাইট থেকে সরাসরি সর্বশেষ সোনা ও রুপার দাম চলে আসবে। চাইলে যেকোনো সময় ম্যানুয়ালিও দাম পরিবর্তন করতে পারবেন (প্রতি ভরি বা গ্রাম লিখলে অন্যটি স্বয়ংক্রিয়ভাবে হিসাব হবে)।',
      fetchOnlineBtn: 'অনলাইন থেকে সর্বশেষ BAJUS দাম আনুন',
      fetchingOnline: 'BAJUS থেকে দাম আনা হচ্ছে...',
      onlineUpdated: 'BAJUS-এর সর্বশেষ দাম সফলভাবে আপডেট হয়েছে!',
      onlineError: 'অনলাইন থেকে দাম আনা যায়নি (ইন্টারনেট সংযোগ পরীক্ষা করুন অথবা ম্যানুয়ালি দাম লিখুন)।',
      bajusSourceBadge: 'সূত্র: BAJUS',
      editPrice: 'দাম পরিবর্তন',
      enterBhoriPrice: 'প্রতি ভরি দাম (৳)',
      enterGramPrice: 'প্রতি গ্রাম দাম (৳)',
      autoSyncHint: 'ভরি ও গ্রামের দাম স্বয়ংক্রিয়ভাবে সিঙ্ক হয়',
      addCustomSilver: 'নতুন রুপার গ্রেড যোগ করুন',
      customGradeNameEn: 'ইংরেজি নাম (যেমন: 18K Silver)',
      customGradeNameBn: 'বাংলা নাম (যেমন: ১৮ ক্যারেট রুপা)',
      customGradeBadge: 'কাস্টম',
      deleteGradeConfirm: 'আপনি কি নিশ্চিতভাবে এই কাস্টম রুপার গ্রেডটি মুছে ফেলতে চান?',
      gradeAdded: 'নতুন রুপার গ্রেড যোগ হয়েছে',
      priceSaved: 'দাম সফলভাবে সেভ হয়েছে',
      invalidPriceError: 'দয়া করে ০ বা তার বেশি সঠিক সংখ্যা লিখুন।',
    },
    calculator: {
      goldTitle: 'প্রফেশনাল সোনা ক্যালকুলেটর',
      silverTitle: 'প্রফেশনাল রুপা ক্যালকুলেটর',
      selectGrade: 'গ্রেড / ক্যারেট নির্বাচন করুন',
      savedRate: 'সংরক্ষিত দর',
      customBhoriRateLabel: '১ ভরির দাম লিখুন (৳) — আপনার ধরা দর অনুযায়ী হিসাব হবে',
      useSavedRate: 'সেভ করা দাম বসান',
      customRateActive: 'কাস্টম ভরি দর চালু',
      noRateWarning: 'এই গ্রেডের দাম এখনো ০ টাকা। নিচে ১ ভরির দাম লিখে হিসাব করুন অথবা দাম সেট করুন।',
      weightInputMode: 'ওজন লেখার ধরন',
      singleUnitMode: 'একক ইউনিট (ভরি/আনা/গ্রাম)',
      traditionalMode: 'ভরি + আনা + রতি + পয়েন্ট',
      enterWeight: 'ওজন লিখুন',
      estimatedValue: 'আনুমানিক মোট মূল্য',
      detailedBreakdown: 'বিস্তারিত হিসাব',
      finalWeightAllUnits: 'সকল এককে চূড়ান্ত ওজন',
      saveToHistory: 'ইতিহাসে সেভ করুন',
      savedToHistory: 'হিসাব ইতিহাসে সেভ হয়েছে!',
      duplicateHistoryInfo: 'এই একই হিসাব ইতিমধ্যেই সর্বশেষ হিসেবে সেভ করা আছে।',
      mathToolsTitle: 'সহায়ক ওজন ও গাণিতিক হিসাব',
      weightAddSubTitle: 'ওজন যোগ / বিয়োগ',
      addWeight: 'যোগ (+)',
      subtractWeight: 'বিয়োগ (−)',
      applyWeightResult: 'মূল ক্যালকুলেটরে বসান',
      percentageLabel: 'শতাংশ / মজুরি বা ছাড় (%)',
      extraChargeOrDiscount: 'শতাংশ হিসাব (+/-)',
      arithmeticTitle: 'সাধারণ ক্যালকুলেটর (+, −, ×, ÷, %)',
      firstValue: 'প্রথম সংখ্যা',
      secondValue: 'দ্বিতীয় সংখ্যা',
      resultLabel: 'ফলাফল',
    },
    converter: {
      title: 'বাংলাদেশ গহনা ওজন কনভার্টার',
      subtitle: 'ভরি, আনা, রতি, পয়েন্ট ↔ গ্রাম — সোজা ও উল্টা দুই দিকেই নির্ভুল রূপান্তর',
      rulesTitle: 'পরিমাপের নিয়ম: ১ ভরি = ১৬ আনা | ১ আনা = ৬ রতি | ১ রতি = ১০ পয়েন্ট | ১ ভরি = ১১.৬৬৪ গ্রাম',
      bidirectionalTab: 'গ্রাম ↔ ভরি-আনা-রতি-পয়েন্ট (দুই দিক)',
      allUnitsTab: 'যেকোনো ১টি একক → সব একক',
      gramToTraditionalHint: 'এখানে গ্রাম লিখলে সাথে সাথে নিচে ভরি, আনা, রতি ও পয়েন্টে দেখাবে',
      traditionalToGramHint: 'এখানে ভরি, আনা, রতি, পয়েন্ট লিখলে সাথে সাথে গ্রামে ও দশমিকে দেখাবে',
      enterValue: 'মান লিখুন',
      selectInputUnit: 'একক বেছে নিন',
      allUnitsOutput: 'মোট একক সমতুল্য (Total Equivalent)',
      traditionalBreakdown: 'ভরি-আনা-রতি-পয়েন্ট বিশ্লেষণ',
      orCombineUnits: 'অথবা মিশ্র ওজন (ভরি-আনা-রতি-পয়েন্ট) দিয়ে গ্রামে দেখুন',
    },
    dollar: {
      title: 'ডলারের দাম ও কনভার্টার (USD ↔ BDT)',
      rateLabel: '১ ডলারের রেট (৳)',
      oneDollarEquals: '১ ডলার =',
      editRate: 'রেট পরিবর্তন',
      saveRate: 'রেট সেভ',
      usdInputLabel: 'ডলার (USD $)',
      bdtInputLabel: 'বাংলাদেশি টাকা (BDT ৳)',
      converterTitle: 'ডলার ↔ টাকা রূপান্তর',
      tabLabel: 'ডলার ↔ টাকা ($ ↔ ৳)',
    },
    graph: {
      title: 'লাইভ সোনা, রুপা ও ক্রুড অয়েল গ্রাফ',
      subtitle: 'বিশ্ববাজারের লাইভ চার্ট — নিজের পছন্দমতো সোনা, রুপা, ক্রুড অয়েল, মুদ্রা ও একক বেছে নিন',
      metalLabel: 'ধাতু / পণ্য',
      crudeOil: 'ক্রুড অয়েল',
      currencyLabel: 'মুদ্রা',
      unitLabel: 'একক',
      rangeLabel: 'সময়সীমা',
      refreshBtn: 'রিফ্রেশ',
      highLabel: 'সর্বোচ্চ',
      lowLabel: 'সর্বনিম্ন',
      openLabel: 'পূর্বের ক্লোজ',
      offlineCacheNotice: 'অফলাইন বা সর্বশেষ ক্যাশ করা চার্ট দেখানো হচ্ছে।',
      fetchError: 'চার্টের ডাটা আনা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
      hoverHint: 'চার্টের উপর মাউস বা আঙুল রাখলে প্রতি মুহূর্তের দাম দেখাবে',
      units: {
        oz: 'OZ (আউন্স)',
        gram: 'G (গ্রাম)',
        kg: 'KG (কেজি)',
        bhori: 'ভরি (11.664g)',
        barrel: 'Barrel (১ ব্যারেল ≈ ১৫৯ লিটার)',
        liter: 'Liter (১ লিটার)',
      },
      ranges: {
        '1d': '১ দিন (1D)',
        '5d': '৫ দিন (5D)',
        '1mo': '১ মাস (1M)',
        '6mo': '৬ মাস (6M)',
        '1y': '১ বছর (1Y)',
      },
    },
    history: {
      title: 'হিসাবের ইতিহাস',
      subtitle: 'শুধুমাত্র ক্যালকুলেটরের সেভ করা হিসাবসমূহ (ক্রয়-বিক্রয় খাতা নয়)',
      searchPlaceholder: 'গ্রেড বা ওজন লিখে খুঁজুন...',
      filterMetal: 'ধাতু অনুযায়ী',
      filterDate: 'তারিখ অনুযায়ী',
      clearAll: 'সব ইতিহাস মুছুন',
      clearAllConfirm: 'আপনি কি সব সংরক্ষিত হিসাবের ইতিহাস স্থায়ীভাবে মুছে ফেলতে চান?',
      deleteConfirm: 'এই হিসাবটি মুছে ফেলবেন?',
      emptyState: 'এখনো কোনো হিসাব সেভ করা হয়নি। ক্যালকুলেটর থেকে হিসাব সেভ করুন।',
      rateUsed: 'ব্যবহৃত দর',
    },
    stock: {
      title: 'ম্যানুয়াল স্টক ব্যবস্থাপনা',
      subtitle: 'আপনার হাতে থাকা সোনা ও রুপার ওজন আপডেট রাখুন',
      manualStockNotice:
        'গুরুত্বপূর্ণ তথ্য: ক্রয়-বিক্রয় খাতা (Notebook) মডিউল বর্তমানে বন্ধ রয়েছে। তাই এখানে স্টকের পরিমাণ আপনাকে নিজে আপডেট করতে হবে। তবে বাজারদর পরিবর্তন করলে আনুমানিক মূল্য স্বয়ংক্রিয়ভাবে আপডেট হবে।',
      totalGoldWeight: 'মোট সোনার ওজন',
      totalSilverWeight: 'মোট রুপার ওজন',
      estimatedGoldValue: 'সোনার স্টকের আনুমানিক মূল্য',
      estimatedSilverValue: 'রুপার স্টকের আনুমানিক মূল্য',
      goldStockByKarat: 'ক্যারেট অনুযায়ী সোনার স্টক',
      silverStockByGrade: 'গ্রেড অনুযায়ী রুপার স্টক',
      updateStock: 'স্টক আপডেট',
      stockUpdated: 'স্টক সফলভাবে আপডেট হয়েছে',
    },
    financial: {
      title: 'বেসিক আর্থিক সারসংক্ষেপ',
      subtitle: 'স্টকের আনুমানিক মূল্য, ম্যানুয়াল খরচ ও আর্থিক নোট',
      limitationNotice:
        'সীমাবদ্ধতা: যেহেতু ক্রয়-বিক্রয় খাতা (Notebook) মডিউল চালু নেই, তাই প্রকৃত ক্রয় খরচ, বিক্রয় আয় বা স্বয়ংক্রিয় লাভ-ক্ষতি হিসাব করা সম্ভব নয়। এখানে কোনো ভুয়া লাভ/ক্ষতি দেখানো হয় না।',
      totalEstimatedInventory: 'মোট স্টকের আনুমানিক মূল্য',
      goldStockValue: 'সোনার স্টক মূল্য',
      silverStockValue: 'রুপার স্টক মূল্য',
      manualExpensesTitle: 'ম্যানুয়াল অতিরিক্ত খরচসমূহ',
      addExpense: 'খরচ যোগ করুন',
      expenseTitle: 'খরচের বিবরণ (যেমন: দোকান ভাড়া)',
      expenseAmount: 'পরিমাণ (৳)',
      expenseDate: 'তারিখ',
      expenseNote: 'নোট (ঐচ্ছিক)',
      totalExpenses: 'মোট অতিরিক্ত খরচ',
      notesTitle: 'আর্থিক নোটবুক (ব্যক্তিগত মন্তব্য)',
      notesPlaceholder: 'আপনার হিসাব সংক্রান্ত যেকোনো নোট এখানে লিখে সেভ করে রাখুন...',
      saveNotes: 'নোট সেভ করুন',
      notesSaved: 'নোট সেভ হয়েছে',
    },
    backup: {
      title: 'ডাটা ব্যাকআপ ও রিস্টোর',
      subtitle: 'JSON ফাইলের মাধ্যমে আপনার সব ডাটা নিরাপদে সংরক্ষণ ও স্থানান্তর করুন',
      noCloudNotice:
        'ক্লাউড সিঙ্ক নেই: কোনো সার্ভার বা ডাটাবেস না থাকায় ফোন থেকে ল্যাপটপে ডাটা স্বয়ংক্রিয়ভাবে সিঙ্ক হয় না। এক ডিভাইস থেকে অন্য ডিভাইসে ডাটা নিতে JSON ব্যাকআপ ডাউনলোড করে অন্য ডিভাইসে রিস্টোর করুন।',
      exportTitle: 'সম্পূর্ণ ব্যাকআপ ডাউনলোড (Export)',
      exportDesc: 'আপনার সোনা-রুপার দাম, স্টক, হিসাবের ইতিহাস, খরচ ও সেটিংস একটি JSON ফাইলে ডাউনলোড করুন।',
      exportBtn: 'JSON ব্যাকআপ ডাউনলোড করুন',
      exportSuccess: 'ব্যাকআপ ফাইল সফলভাবে ডাউনলোড হয়েছে!',
      importTitle: 'ব্যাকআপ থেকে পুনরুদ্ধার (Restore)',
      importDesc: 'পূর্বে ডাউনলোড করা AURIX Commodity Calculator JSON ফাইলটি নির্বাচন করুন।',
      importBtn: 'JSON ফাইল বেছে নিন',
      confirmOverwrite:
        'সতর্কতা: রিস্টোর করলে বর্তমান ডিভাইসের সব ডাটা মুছে গিয়ে ব্যাকআপ ফাইলের ডাটা বসে যাবে। আপনি কি এগিয়ে যেতে চান?',
      restoreSuccess: 'সব ডাটা সফলভাবে রিস্টোর হয়েছে!',
      invalidFileError:
        'ব্যাকআপ ফাইলটি সঠিক নয় বা ক্ষতিগ্রস্ত হয়েছে। দয়া করে সঠিক AURIX Commodity Calculator JSON ফাইল দিন।',
    },
    settings: {
      title: 'অ্যাপ সেটিংস',
      subtitle: 'ভাষা, থিম, একক এবং লোকাল ডাটা পরিচালনা করুন',
      languageSection: 'ভাষা নির্বাচন',
      themeSection: 'গোল্ড থিম স্টাইল',
      royalGold: 'রয়্যাল গোল্ড (ক্লাসিক)',
      champagneGold: 'শ্যাম্পেইন গোল্ড (নরম আলো)',
      currencySection: 'মুদ্রা',
      currencyValue: 'বাংলাদেশি টাকা — BDT (৳)',
      defaultUnitSection: 'ক্যালকুলেটরের ডিফল্ট ওজন একক',
      quickShortcuts: 'দ্রুত লিংক',
      dangerZone: 'সতর্ক অঞ্চল (Danger Zone)',
      clearAllLocalData: 'সকল লোকাল ডাটা মুছে ফেলুন',
      clearAllConfirm:
        'আপনি কি নিশ্চিত? এটি করলে দাম, স্টক, হিসাবের ইতিহাস এবং নোট সব মুছে যাবে। আগে JSON ব্যাকআপ নেওয়ার পরামর্শ দেওয়া হলো।',
      dataCleared: 'সকল লোকাল ডাটা রিসেট করা হয়েছে।',
      appInfoTitle: 'অ্যাপ সম্পর্কে তথ্য',
      appInfoDesc:
        'AURIX Commodity Calculator v1.0 — ১০০% অফলাইন-সমর্থিত ওয়েব অ্যাপ (PWA)। কোনো লগইন, পাসওয়ার্ড বা ডাটাবেস ছাড়াই ব্রাউজারের IndexedDB-তে ডাটা সংরক্ষিত থাকে।',
      notebookDisabledInfo: 'ক্রয়-বিক্রয় খাতা (Notebook) মডিউল আপাতত বন্ধ আছে। ভবিষ্যতে চাইলে সহজেই যুক্ত করা যাবে।',
    },
  },
  en: {
    appName: 'AURIX Commodity Calculator',
    appTagline: 'Commodity Calculator & Stock Manager',
    offlineBadge: 'Offline Ready',
    onlineBadge: 'Online (Saved Locally)',
    languageLabel: 'Language',
    bangla: 'বাংলা',
    english: 'English',
    nav: {
      dashboard: 'Dashboard',
      'gold-price': 'Gold Price',
      'silver-price': 'Silver Price',
      'crude-oil-price': 'Crude Oil Price',
      'market-graph': 'Live Graph',
      'gold-calculator': 'Gold Calculator',
      'silver-calculator': 'Silver Calculator',
      receipt: 'Receipt / Slip',
      'ai-bot': 'AI Bot Assistant',
      'weight-converter': 'Weight Converter',
      history: 'Calculation History',
      stock: 'Stock Management',
      financial: 'Financial Overview',
      backup: 'Backup & Restore',
      settings: 'Settings',
      help: 'Help & Guide',
    },
    units: {
      bhori: 'Bhori',
      ana: 'Ana',
      roti: 'Roti',
      point: 'Point',
      gram: 'Gram',
    },
    common: {
      save: 'Save',
      saved: 'Saved',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      clear: 'Clear',
      copy: 'Copy',
      copied: 'Copied!',
      confirm: 'Confirm',
      search: 'Search',
      filter: 'Filter',
      all: 'All',
      gold: 'Gold',
      silver: 'Silver',
      bdt: 'BDT (৳)',
      perBhori: 'Per Bhori',
      perGram: 'Per Gram',
      lastUpdated: 'Last Updated',
      notUpdatedYet: 'Price not set yet',
      total: 'Total',
      close: 'Close',
      add: 'Add',
      reset: 'Reset',
      loading: 'Loading local data...',
      errorTitle: 'Something went wrong',
      noData: 'No records found',
    },
    dashboard: {
      welcomeTitle: 'Welcome to AURIX Commodity Calculator',
      welcomeSubtitle: 'Offline-first jewellery pricing, calculations, and stock saved safely on your device',
      currentGoldPrice: 'Current Gold Price (22K)',
      currentSilverPrice: 'Current Silver Price',
      goldCalculator: 'Gold Calculator',
      silverCalculator: 'Silver Calculator',
      weightConverter: 'Weight Converter',
      calculationHistory: 'Calculation History',
      currentGoldStock: 'Current Gold Stock',
      currentSilverStock: 'Current Silver Stock',
      backupRestore: 'Backup & Restore',
      settings: 'Settings',
      setPriceHint: 'Tap to set price',
      openModule: 'Open',
      itemsRecorded: 'saved calculations',
      localOnlyNotice:
        'All data is stored locally in your browser (IndexedDB). Use Backup & Restore to move data between devices manually.',
    },
    prices: {
      goldTitle: 'Gold Price Management',
      goldSubtitle: 'Set accurate manual rates (1 Bhori = 11.664 Grams)',
      silverTitle: 'Silver Price Management',
      silverSubtitle: 'Manage standard and custom silver grade prices',
      manualSourceNote:
        'Click "Fetch Latest BAJUS Prices" to load official rates directly from bajus.org when online. You can also edit any rate manually at any time (per-bhori and per-gram sync automatically).',
      fetchOnlineBtn: 'Fetch Latest BAJUS Prices',
      fetchingOnline: 'Fetching live BAJUS prices...',
      onlineUpdated: 'Latest BAJUS prices updated successfully!',
      onlineError: 'Could not fetch online prices (check internet connection or enter rates manually).',
      bajusSourceBadge: 'Source: BAJUS',
      editPrice: 'Edit Price',
      enterBhoriPrice: 'Price per Bhori (৳)',
      enterGramPrice: 'Price per Gram (৳)',
      autoSyncHint: 'Per-bhori and per-gram values sync automatically',
      addCustomSilver: 'Add Custom Silver Grade',
      customGradeNameEn: 'English Name (e.g. 18K Silver)',
      customGradeNameBn: 'Bengali Name (e.g. ১৮ ক্যারেট রুপা)',
      customGradeBadge: 'Custom',
      deleteGradeConfirm: 'Are you sure you want to delete this custom silver grade?',
      gradeAdded: 'Custom silver grade added',
      priceSaved: 'Price saved successfully',
      invalidPriceError: 'Please enter a valid number (0 or greater).',
    },
    calculator: {
      goldTitle: 'Professional Gold Calculator',
      silverTitle: 'Professional Silver Calculator',
      selectGrade: 'Select Grade / Karat',
      savedRate: 'Saved Rate',
      customBhoriRateLabel: '1 Bhori Price (৳) — Edit anytime for custom calculation',
      useSavedRate: 'Reset to Saved Rate',
      customRateActive: 'Custom Rate Active',
      noRateWarning: 'This grade price is currently ৳0. Enter a 1-Bhori price below or set its saved price.',
      weightInputMode: 'Weight Input Mode',
      singleUnitMode: 'Single Unit',
      traditionalMode: 'Bhori + Ana + Roti + Point',
      enterWeight: 'Enter Weight',
      estimatedValue: 'Estimated Value',
      detailedBreakdown: 'Detailed Calculation',
      finalWeightAllUnits: 'Final Weight in All Units',
      saveToHistory: 'Save to History',
      savedToHistory: 'Calculation saved to history!',
      duplicateHistoryInfo: 'This exact calculation is already saved as your latest record.',
      mathToolsTitle: 'Weight & Math Helpers',
      weightAddSubTitle: 'Weight Addition / Subtraction',
      addWeight: 'Add (+)',
      subtractWeight: 'Subtract (−)',
      applyWeightResult: 'Use in Calculator',
      percentageLabel: 'Percentage / Making or Discount (%)',
      extraChargeOrDiscount: 'Percentage Adjustment (+/-)',
      arithmeticTitle: 'Standard Calculator (+, −, ×, ÷, %)',
      firstValue: 'First Number',
      secondValue: 'Second Number',
      resultLabel: 'Result',
    },
    converter: {
      title: 'Bangladesh Jewellery Weight Converter',
      subtitle: 'Two-way conversion between Bhori-Ana-Roti-Point and Gram',
      rulesTitle: 'Rules: 1 Bhori = 16 Ana | 1 Ana = 6 Roti | 1 Roti = 10 Point | 1 Bhori = 11.664 Gram',
      bidirectionalTab: 'Gram ↔ Bhori-Ana-Roti-Point (Two-Way)',
      allUnitsTab: 'Any Single Unit → All Units',
      gramToTraditionalHint: 'Type Grams here to instantly see Bhori, Ana, Roti & Point below',
      traditionalToGramHint: 'Type Bhori, Ana, Roti & Point here to instantly see Grams above',
      enterValue: 'Enter Value',
      selectInputUnit: 'Select Input Unit',
      allUnitsOutput: 'Total Equivalent in Each Unit',
      traditionalBreakdown: 'Bhori-Ana-Roti-Point Breakdown',
      orCombineUnits: 'Or enter combined Bhori-Ana-Roti-Point to convert',
    },
    dollar: {
      title: 'USD Dollar Rate & Converter (USD ↔ BDT)',
      rateLabel: '1 USD Rate (৳)',
      oneDollarEquals: '1 USD =',
      editRate: 'Edit Rate',
      saveRate: 'Save Rate',
      usdInputLabel: 'US Dollar (USD $)',
      bdtInputLabel: 'Bangladeshi Taka (BDT ৳)',
      converterTitle: 'Dollar ↔ Taka Converter',
      tabLabel: 'Dollar ↔ Taka ($ ↔ ৳)',
    },
    graph: {
      title: 'Live Gold, Silver & Crude Oil Graph',
      subtitle: 'Interactive market chart — choose Asset, Currency, Unit, and Timeframe',
      metalLabel: 'Asset',
      crudeOil: 'Crude Oil',
      currencyLabel: 'Currency',
      unitLabel: 'Unit',
      rangeLabel: 'Timeframe',
      refreshBtn: 'Refresh',
      highLabel: 'High',
      lowLabel: 'Low',
      openLabel: 'Prev. Close',
      offlineCacheNotice: 'Showing last cached offline chart.',
      fetchError: 'Could not load chart data. Please check your connection and try again.',
      hoverHint: 'Hover or drag across the chart to inspect price at any point',
      units: {
        oz: 'OZ (Troy Ounce)',
        gram: 'G (Gram)',
        kg: 'KG (Kilogram)',
        bhori: 'Bhori (11.664g)',
        barrel: 'Barrel (≈ 159 Liters)',
        liter: 'Liter (1 L)',
      },
      ranges: {
        '1d': '1 Day (1D)',
        '5d': '5 Days (5D)',
        '1mo': '1 Month (1M)',
        '6mo': '6 Months (6M)',
        '1y': '1 Year (1Y)',
      },
    },
    history: {
      title: 'Calculation History',
      subtitle: 'Calculator operations only (not a buy/sell transaction ledger)',
      searchPlaceholder: 'Search by grade or weight...',
      filterMetal: 'Filter by Metal',
      filterDate: 'Filter by Date',
      clearAll: 'Clear All History',
      clearAllConfirm: 'Are you sure you want to permanently clear all calculation history?',
      deleteConfirm: 'Delete this calculation record?',
      emptyState: 'No calculations saved yet. Save calculations from the Gold or Silver Calculator.',
      rateUsed: 'Rate Used',
    },
    stock: {
      title: 'Manual Stock Management',
      subtitle: 'Track your current gold and silver inventory weights manually',
      manualStockNotice:
        'Note: Stock quantities are manually maintained and are not automatically calculated from purchases or sales because the Notebook module is disabled. Estimated values update automatically when market prices change.',
      totalGoldWeight: 'Total Gold Weight',
      totalSilverWeight: 'Total Silver Weight',
      estimatedGoldValue: 'Estimated Gold Stock Value',
      estimatedSilverValue: 'Estimated Silver Stock Value',
      goldStockByKarat: 'Gold Stock by Karat',
      silverStockByGrade: 'Silver Stock by Grade',
      updateStock: 'Update Stock',
      stockUpdated: 'Stock updated successfully',
    },
    financial: {
      title: 'Basic Financial Overview',
      subtitle: 'Estimated stock valuation, manual additional expenses, and notes',
      limitationNotice:
        'Limitation: Because the Buy/Sell Notebook module is disabled, actual purchase cost, sales revenue, and automatic profit/loss cannot be calculated. No fake profit/loss figures are generated.',
      totalEstimatedInventory: 'Total Estimated Stock Value',
      goldStockValue: 'Gold Stock Value',
      silverStockValue: 'Silver Stock Value',
      manualExpensesTitle: 'Manually Entered Additional Expenses',
      addExpense: 'Add Expense',
      expenseTitle: 'Expense Title (e.g. Shop Rent)',
      expenseAmount: 'Amount (৳)',
      expenseDate: 'Date',
      expenseNote: 'Note (Optional)',
      totalExpenses: 'Total Additional Expenses',
      notesTitle: 'Financial Notes',
      notesPlaceholder: 'Write any manual financial reminders or notes here...',
      saveNotes: 'Save Notes',
      notesSaved: 'Financial notes saved',
    },
    backup: {
      title: 'Backup & Restore',
      subtitle: 'Safely export and restore all local application data as JSON',
      noCloudNotice:
        'No Cloud Sync: Without a backend or database, automatic phone-to-laptop sync is not possible. Download a JSON backup on one device and restore it on another to transfer your data manually.',
      exportTitle: 'Export Full Backup (JSON)',
      exportDesc: 'Download all prices, stock quantities, calculation history, expenses, and settings in one file.',
      exportBtn: 'Download JSON Backup',
      exportSuccess: 'Backup file downloaded successfully!',
      importTitle: 'Restore from Backup',
      importDesc: 'Select a previously exported AURIX Commodity Calculator JSON backup file.',
      importBtn: 'Choose JSON File',
      confirmOverwrite:
        'Warning: Restoring will replace all current data on this device with the backup file data. Do you want to continue?',
      restoreSuccess: 'All data restored successfully!',
      invalidFileError:
        'Invalid or corrupted backup file. Please choose a valid AURIX Commodity Calculator JSON backup.',
    },
    settings: {
      title: 'Application Settings',
      subtitle: 'Configure language, theme, default weight unit, and local data',
      languageSection: 'Language',
      themeSection: 'Gold Theme Accent',
      royalGold: 'Royal Gold (Classic)',
      champagneGold: 'Champagne Gold (Warm)',
      currencySection: 'Currency',
      currencyValue: 'Bangladeshi Taka — BDT (৳)',
      defaultUnitSection: 'Default Calculator Weight Unit',
      quickShortcuts: 'Quick Actions',
      dangerZone: 'Danger Zone',
      clearAllLocalData: 'Clear All Local Data',
      clearAllConfirm:
        'Are you sure? This will reset all saved prices, stock, calculation history, and notes. We recommend downloading a JSON backup first.',
      dataCleared: 'All local data has been reset.',
      appInfoTitle: 'Application Information',
      appInfoDesc:
        'AURIX Commodity Calculator v1.0 — 100% offline-capable Progressive Web App. Data is stored locally in IndexedDB with zero login or external database setup.',
      notebookDisabledInfo:
        'The Buy/Sell Notebook module is currently disabled by design and can be added cleanly in a future update.',
    },
  },
};
