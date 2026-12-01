import React from 'react';
import {
  ArrowUpRight,
  Calculator,
  Coins,
  DatabaseBackup,
  Droplets,
  HelpCircle,
  History,
  LayoutDashboard,
  Package,
  Scale,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types/jewellery';

interface HelpPageProps {
  onNavigate: (section: NavSection) => void;
}

interface GuideSection {
  id: NavSection;
  icon: React.ComponentType<{ className?: string }>;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  stepsBn: string[];
  stepsEn: string[];
  exampleBn?: string;
  exampleEn?: string;
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    titleBn: '১. হোম ড্যাশবোর্ড ও লাইভ বাজারদর',
    titleEn: '1. Home Dashboard & Live Market Prices',
    summaryBn:
      'অ্যাপ খোলার সাথে সাথেই এখানে আজকের সোনা, রুপা, ক্রুড অয়েল, ডলার রেট এবং আপনার হাতে থাকা স্টকের এক নজরের হিসাব দেখতে পাবেন।',
    summaryEn:
      'See today’s Gold, Silver, Crude Oil, USD-to-BDT exchange rate, and your current stock summary at a glance.',
    stepsBn: [
      'উপরে থাকা "অনলাইন থেকে সর্বশেষ BAJUS দাম আনুন" বাটনে ক্লিক করলে ইন্টারনেট থাকলে সরাসরি BAJUS-এর সোনা/রুপার দাম, বিশ্ববাজারের ১ আউন্স ($) দাম, ক্রুড অয়েলের দাম এবং ১ ডলার সমান কত টাকা — সব একসাথে আপডেট হবে।',
      'ডলার বক্সের ভেতরে ডলারে ($) লিখলে সাথে সাথে টাকায় (৳) এবং টাকায় (৳) লিখলে ডলারে ($) কত হয় তা দেখাবে। চাইলে "রেট পরিবর্তন" চেপে নিজের মতো ডলারের দরও বসাতে পারবেন।',
      'যেকোনো কার্ডে ট্যাপ করলেই সরাসরি সেই পেজে চলে যেতে পারবেন।',
    ],
    stepsEn: [
      'Click "Fetch Latest BAJUS Prices" while online to update BAJUS Gold & Silver rates, international 1 oz ($) spot prices, Crude Oil price, and live USD-to-BDT exchange rate together.',
      'Inside the Dollar widget, type any USD ($) amount to see BDT (৳), or type BDT (৳) to see USD ($). You can also click "Edit Rate" to set your own custom exchange rate.',
      'Tap any dashboard card to jump straight to that module.',
    ],
  },
  {
    id: 'gold-price',
    icon: Coins,
    titleBn: '২. সোনার দাম ও রুপার দাম ব্যবস্থাপনা',
    titleEn: '2. Gold & Silver Price Management',
    summaryBn:
      '24K, 22K, 21K, 18K এবং সনাতন সোনা বা রুপার প্রতি ভরি ও প্রতি গ্রামের দাম দেখতে এবং প্রয়োজনে নিজে হাতে পরিবর্তন করতে পারবেন।',
    summaryEn:
      'View and manually edit per-bhori and per-gram prices for 24K, 22K, 21K, 18K, and Sanatan Gold or Silver grades.',
    stepsBn: [
      'দাম পরিবর্তন করতে যেকোনো কার্ডের "এডিট" বাটনে চাপ দিন।',
      'শুধু "প্রতি ভরি দাম" লিখলেই "প্রতি গ্রাম দাম" (১ ভরি = ১১.৬৬৪ গ্রাম হিসেবে) নিজে থেকেই হিসাব হয়ে যাবে। আবার শুধু প্রতি গ্রাম লিখলেও প্রতি ভরি বের হয়ে যাবে।',
      'রুপার দাম পেজে "নতুন রুপার গ্রেড যোগ করুন" বাটনে ক্লিক করে নিজের পছন্দমতো নতুন রুপার গ্রেড যোগ করতে ও মুছতে পারবেন।',
    ],
    stepsEn: [
      'Click "Edit" on any grade card to update its price manually.',
      'Typing either "Price per Bhori" or "Price per Gram" automatically calculates the other using 1 Bhori = 11.664 Grams.',
      'On the Silver Price page, use "Add Custom Silver Grade" to add, edit, or delete custom silver grades.',
    ],
  },
  {
    id: 'gold-calculator',
    icon: Calculator,
    titleBn: '৩. সোনা ও রুপা ক্যালকুলেটর (দাম হিসাব ও যোগ-বিয়োগ)',
    titleEn: '3. Gold & Silver Calculators (Pricing, Add & Subtract)',
    summaryBn:
      'কাস্টমারের গহনার ওজন অনুযায়ী সাথে সাথে দাম বের করা, কাস্টম ১ ভরির দর ধরা, মজুরি/ছাড় (%) যোগ-বিয়োগ এবং দুটি ওজন যোগ বা বিয়োগ করার সম্পূর্ণ সমাধান।',
    summaryEn:
      'Calculate ornament prices instantly using saved or custom 1-Bhori rates, adjust making charges/discounts (%), and add or subtract two weights.',
    stepsBn: [
      'ধাপ ১: প্রথমে উপরে ক্যারেট বা গ্রেড (যেমন ২২ ক্যারেট) বেছে নিন।',
      'ধাপ ২: "১ ভরির দাম লিখুন (৳)" বক্সে সেভ করা দাম থাকবে। আপনি যদি কাস্টমারের সাথে কথা বলে অন্য কোনো দর ধরতে চান, ওই বক্সেই নতুন দাম (যেমন 195000) লিখে দিন — বাকি সব হিসাব ওই দর অনুযায়ীই হবে।',
      'ধাপ ৩: "ভরি", "আনা", "রতি", "পয়েন্ট" বক্সে ওজন লিখুন (অথবা "একক ইউনিট" বেছে শুধু গ্রাম বা ভরি লিখুন)। ডানপাশে সাথে সাথে মোট টাকা দেখাবে।',
      'মজুরি বা ছাড় (%) যোগ-বিয়োগ: "শতাংশ (%)" বক্সে "+ %" বেছে ১০ লিখলে ১০% মজুরি যোগ হবে; "− %" বেছে লিখলে ছাড় বিয়োগ হবে।',
      'দুইটি গহনার ওজন যোগ বা বিয়োগ: নিচে "ওজন যোগ / বিয়োগ" বক্সে প্রথম ওজন ও দ্বিতীয় ওজন লিখে "যোগ (+)" বা "বিয়োগ (−)" বেছে নিন। এরপর "মূল ক্যালকুলেটরে বসান" চাপলে সেই ওজন সরাসরি উপরের ক্যালকুলেটরে বসে যাবে!',
      'সাধারণ ক্যালকুলেটর: একদম নিচে ডানপাশে "+, −, ×, ÷, %" দিয়ে যেকোনো সংখ্যার সাধারণ যোগ-বিয়োগ-গুণ-ভাগ করতে পারবেন।',
      'সবশেষে "কপি করুন" দিয়ে হিসাব কপি বা "ইতিহাসে সেভ করুন" দিয়ে সেভ করে রাখুন।',
    ],
    stepsEn: [
      'Step 1: Select a Karat or Silver Grade at the top.',
      'Step 2: Check the "1 Bhori Price (৳)" box. It uses your saved rate by default, or you can type any custom 1-Bhori price right there.',
      'Step 3: Enter weight in Bhori, Ana, Roti, Point (or switch to Single Unit for Gram/etc.). The estimated price updates immediately.',
      'Making Charge / Discount (%): Choose "+ %" to add a percentage (e.g. making charge) or "− %" to subtract a percentage discount.',
      'Weight Add / Subtract: Use the "Weight Addition / Subtraction" tool below to add or subtract two weights and click "Use in Calculator" to transfer the result.',
      'Standard Calculator: Use the "+, −, ×, ÷, %" tool for quick general arithmetic.',
      'Click "Copy" to copy the summary or "Save to History" to store it locally.',
    ],
    exampleBn:
      'উদাহরণ: ১ ভরির দাম ১,৯৫,০০০ টাকা ধরে ২ ভরি ৪ আনা সোনার দাম জানতে → ১ ভরির বক্সে 195000 লিখুন, তারপর ভরি=2 এবং আনা=4 লিখলেই মোট দাম = ৳ ৪,৩৮,৭৫০ দেখাবে।',
    exampleEn:
      'Example: To price 2 Bhori 4 Ana at ৳195,000/Bhori → type 195000 in the 1-Bhori box, set Bhori=2 and Ana=4 → Total = ৳ 438,750.',
  },
  {
    id: 'weight-converter',
    icon: Scale,
    titleBn: '৪. ওজন ও ডলার কনভার্টার (সোজা ও উল্টা দুই দিকেই)',
    titleEn: '4. Weight & Dollar Converter (Two-Way Conversion)',
    summaryBn:
      'গ্রাম থেকে ভরি-আনা-রতি-পয়েন্ট, ভরি-আনা-রতি-পয়েন্ট থেকে গ্রাম এবং ডলার থেকে টাকা বা টাকা থেকে ডলারে রূপান্তর করুন।',
    summaryEn:
      'Convert Grams ↔ Bhori-Ana-Roti-Point in both directions, convert any single unit to all units, and convert USD ↔ BDT.',
    stepsBn: [
      'মূল সূত্র: ১ ভরি = ১৬ আনা | ১ আনা = ৬ রতি | ১ রতি = ১০ পয়েন্ট | ১ ভরি = ১১.৬৬৪ গ্রাম।',
      'গ্রাম → ভরি-আনা-রতি-পয়েন্ট: প্রথম ট্যাবের উপরের "গ্রাম" বক্সে যেকোনো সংখ্যা (যেমন 15) লিখলেই সাথে সাথে নিচের ৪টি বক্সে ভরি, আনা, রতি ও পয়েন্ট দেখাবে।',
      'ভরি-আনা-রতি-পয়েন্ট → গ্রাম (উল্টা দিক): নিচের ৪টি বক্সে ভরি, আনা, রতি, পয়েন্ট লিখলেই উপরের গ্রাম বক্সে মোট গ্রাম দেখাবে।',
      'যেকোনো ১টি একক → সব একক: দ্বিতীয় ট্যাবে যেকোনো একটি একক বেছে মান লিখলে সব এককে মোট সমতুল্য দেখাবে।',
      'ডলার ↔ টাকা: তৃতীয় ট্যাবে "$ ↔ ৳" থেকে ডলারে লিখলে টাকা ও টাকায় লিখলে ডলার দেখাবে।',
    ],
    stepsEn: [
      'Core Rules: 1 Bhori = 16 Ana | 1 Ana = 6 Roti | 1 Roti = 10 Point | 1 Bhori = 11.664 Grams.',
      'Gram → Traditional: Type any number in the Gram box on Tab 1 to immediately see Bhori, Ana, Roti & Point below.',
      'Traditional → Gram (Reverse): Type in the Bhori, Ana, Roti, Point boxes to immediately update total Grams above.',
      'Single Unit → All Units: Use Tab 2 to convert any one unit into all equivalents.',
      'Dollar ↔ Taka: Use Tab 3 for instant USD ↔ BDT conversion.',
    ],
    exampleBn:
      'উদাহরণ: গ্রাম বক্সে 11.664 লিখলে ভরি=1, আনা=0, রতি=0, পয়েন্ট=0 দেখাবে। আর ভরি=0, আনা=8 লিখলে গ্রাম=5.832 দেখাবে।',
    exampleEn:
      'Example: Typing 11.664 in Grams shows 1 Bhori 0 Ana 0 Roti 0 Point. Entering 8 Ana shows 5.832 Grams.',
  },
  {
    id: 'crude-oil-price',
    icon: Droplets,
    titleBn: '৫. ক্রুড অয়েলের দাম (Crude Oil)',
    titleEn: '5. Crude Oil Price',
    summaryBn:
      'অপরিশোধিত তেলের (Crude Oil) প্রতি ব্যারেল ও প্রতি লিটারের লাইভ দাম ডলার ($) এবং বাংলাদেশি টাকায় (৳) দেখুন।',
    summaryEn:
      'Track live Crude Oil prices per Barrel (≈159 L) and per Liter in both USD ($) and BDT (৳).',
    stepsBn: [
      '"ক্রুড অয়েলের দাম" পেজে ১ ব্যারেল (প্রায় ১৫৯ লিটার / 158.987 L) এবং ১ লিটারের লাইভ $ এবং ৳ দাম দেখা যায়।',
      'প্রয়োজনে "লাইভ দাম আনুন" চেপে আপডেট করতে বা "এডিট" চেপে ম্যানুয়ালি ব্যারেলের দাম বসাতে পারবেন।',
    ],
    stepsEn: [
      'View live per-Barrel (≈159 L / 158.987 L) and per-Liter prices in USD ($) and BDT (৳).',
      'Click "Fetch Live Price" to refresh anytime, or "Edit" to enter a custom barrel price manually.',
    ],
  },
  {
    id: 'market-graph',
    icon: TrendingUp,
    titleBn: '৬. লাইভ গ্রাফ (Gold, Silver & Crude Oil)',
    titleEn: '6. Live Market Graph',
    summaryBn:
      'বিশ্ববাজারের সোনা, রুপা এবং ক্রুড অয়েলের দাম সময়ের সাথে কীভাবে উঠানামা করছে তা ইন্টারেক্টিভ গ্রাফে দেখুন।',
    summaryEn:
      'View interactive market charts for Gold, Silver, and Crude Oil with customizable dropdowns.',
    stepsBn: [
      '"লাইভ গ্রাফ" পেজে উপরে ৩টি বাটন থেকে সোনা, রুপা বা ক্রুড অয়েল বেছে নিন।',
      'এরপর ড্রপডাউন মেনু থেকে মুদ্রা (USD বা BDT), একক (OZ / গ্রাম / কেজি / ভরি অথবা Barrel / Liter) এবং সময়সীমা (১ দিন থেকে ১ বছর) বেছে নিলেই চার্ট বদলে যাবে।',
      'চার্টের রেখার ওপর মাউস বা আঙুল রাখলে সেই সময়ের সঠিক দাম ও তারিখ-সময় দেখতে পাবেন।',
    ],
    stepsEn: [
      'Pick Gold, Silver, or Crude Oil at the top of the Live Graph page.',
      'Use the dropdowns to switch Currency (USD/BDT), Unit (OZ/G/KG/Bhori or Barrel/Liter), and Timeframe (1D to 1Y).',
      'Hover or drag your finger over the chart line to inspect the exact price and timestamp at any point.',
    ],
  },
  {
    id: 'history',
    icon: History,
    titleBn: '৭. হিসাবের ইতিহাস (Calculation History)',
    titleEn: '7. Calculation History',
    summaryBn:
      'সোনা বা রুপা ক্যালকুলেটর থেকে যেসব হিসাব আপনি "ইতিহাসে সেভ করুন" দিয়ে সেভ করবেন, সেগুলো এখানে সংরক্ষিত থাকে।',
    summaryEn:
      'All calculations saved from the Gold or Silver Calculator are stored here safely on your device.',
    stepsBn: [
      'সার্চ বক্সে গ্রেডের নাম বা ওজন লিখে পুরনো হিসাব খুঁজে বের করতে পারবেন।',
      '"সব / সোনা / রুপা" বাটন এবং তারিখ ফিল্টার ব্যবহার করে নির্দিষ্ট দিনের হিসাব দেখা যাবে।',
      'চাইলে আলাদা কোনো হিসাব বা কনফার্ম করে সব ইতিহাস একসাথে মুছে ফেলতে পারবেন। (এটি শুধু ক্যালকুলেটর হিসাবের ইতিহাস, ক্রয়-বিক্রয়ের খাতা নয়।)',
    ],
    stepsEn: [
      'Use the search bar to find past calculations by grade or weight.',
      'Filter by All / Gold / Silver or pick a specific date.',
      'Delete individual entries or clear all history with confirmation. (This stores calculator records only, not a buy/sell ledger.)',
    ],
  },
  {
    id: 'stock',
    icon: Package,
    titleBn: '৮. স্টক ব্যবস্থাপনা ও আর্থিক সারসংক্ষেপ',
    titleEn: '8. Stock Management & Financial Overview',
    summaryBn:
      'আপনার দোকানে বর্তমানে কোন ক্যারেটের কতটুকু সোনা ও রুপা আছে তা লিখে রাখুন এবং বাজারদর অনুযায়ী আনুমানিক মূল্য দেখুন।',
    summaryEn:
      'Manually track your current Gold & Silver inventory weights by grade and view live estimated stock values and expenses.',
    stepsBn: [
      '"স্টক ব্যবস্থাপনা" পেজে প্রতিটি ক্যারেট/গ্রেডের পাশে "এডিট" চাপলে ভরি-আনা-রতি-পয়েন্ট বা গ্রামে স্টকের ওজন লিখে সেভ করা যাবে।',
      'দাম আপডেট হলে স্টকের আনুমানিক মোট টাকা (৳) নিজে থেকেই নতুন দরে হিসাব হয়ে যাবে।',
      '"আর্থিক সারসংক্ষেপ" পেজে মোট স্টকের আনুমানিক মূল্য, দোকানের অতিরিক্ত খরচ (যেমন: বিদ্যুৎ বিল/ভাড়া) যোগ করা এবং ব্যক্তিগত নোট লিখে রাখা যায়।',
      'নোট: ক্রয়-বিক্রয় খাতা (Notebook) বন্ধ থাকায় স্টক ও খরচ ম্যানুয়ালি লিখতে হয় এবং কোনো ভুয়া লাভ-ক্ষতি দেখানো হয় না।',
    ],
    stepsEn: [
      'In Stock Management, click "Edit" on any karat/grade to update your stock weight in Bhori-Ana-Roti-Point or Grams.',
      'Whenever market prices update, your estimated stock valuation recalculates automatically.',
      'In Financial Overview, review total estimated stock value, record manual shop expenses, and save personal financial notes.',
      'Note: Since the Buy/Sell Notebook is disabled, stock and expenses are maintained manually without fabricated profit/loss figures.',
    ],
  },
  {
    id: 'backup',
    icon: DatabaseBackup,
    titleBn: '৯. ব্যাকআপ, রিস্টোর ও অফলাইন ব্যবহার',
    titleEn: '9. Backup, Restore & Offline App Use',
    summaryBn:
      'আপনার সব তথ্য ইন্টারনেট ছাড়াই আপনার ফোন বা ল্যাপটপের ব্রাউজারে (IndexedDB) সেভ থাকে। অন্য ডিভাইসে নিতে JSON ব্যাকআপ ব্যবহার করুন।',
    summaryEn:
      'All data is stored locally in your browser (IndexedDB) for offline use. Use JSON Backup & Restore to transfer data between devices.',
    stepsBn: [
      'ব্যাকআপ নিতে: "ব্যাকআপ ও রিস্টোর" পেজে গিয়ে "JSON ব্যাকআপ ডাউনলোড করুন" বাটনে ক্লিক করুন। একটি `.json` ফাইল সেভ হবে।',
      'অন্য ডিভাইসে নিতে: ওই `.json` ফাইলটি WhatsApp, ইমেইল বা Drive দিয়ে অন্য ফোনে/ল্যাপটপে পাঠান, তারপর সেখানে "JSON ফাইল বেছে নিন" দিয়ে রিস্টোর করুন।',
      'কেন অটো-সিঙ্ক হয় না: কোনো সার্ভার বা ডাটাবেস না থাকায় এক ডিভাইস থেকে অন্য ডিভাইসে ডাটা নিজে নিজে যায় না — তাই মাঝে মাঝে ব্যাকআপ ডাউনলোড করে রাখা নিরাপদ।',
      'অ্যাপ হিসেবে ইনস্টল: ফোনে Chrome মেনু (⋮) → "Install app" / "Add to Home screen" এবং কম্পিউটারে Chrome/Edge ঠিকানা বারের Install আইকনে ক্লিক করলেই সাধারণ অ্যাপের মতো ইনস্টল হবে এবং অফলাইনেও চলবে।',
    ],
    stepsEn: [
      'Export Backup: Go to Backup & Restore and click "Download JSON Backup" to save your `.json` file.',
      'Transfer to Another Device: Send that `.json` file to your phone or laptop and click "Choose JSON File" to restore it.',
      'No Cloud Sync: Without an external server or database, data stays locally on each device. Back up regularly to stay safe.',
      'Install as App (PWA): In Chrome on Android tap ⋮ → "Install app", or on Windows Chrome/Edge click the Install icon in the address bar. Once cached, calculators and saved data work offline.',
    ],
  },
];

export const HelpPage: React.FC<HelpPageProps> = ({ onNavigate }) => {
  const { lang, setLanguage } = useApp();

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="gold-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-2xl bg-[#D4AF37]/15 text-[#E5C158] shrink-0">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold gold-gradient-text font-display">
              {lang === 'bn'
                ? 'অ্যাপ ব্যবহারের সম্পূর্ণ গাইডলাইন (সহায়িকা)'
                : 'Complete App User Guide & Help'}
            </h2>
            <p className="text-sm text-[#CBD5E1] mt-1">
              {lang === 'bn'
                ? 'নতুন ব্যবহারকারী হলেও নিচের সহজ ধাপগুলো পড়লে অ্যাপের প্রতিটি কাজ বুঝতে পারবেন।'
                : 'Step-by-step instructions in plain language explaining every feature, calculation, and conversion.'}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-[#0D0D11] border border-[#D4AF37]/25 p-1 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setLanguage('bn')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              lang === 'bn' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
            }`}
          >
            বাংলা গাইড
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              lang === 'en' ? 'bg-[#D4AF37] text-[#0A0A0C]' : 'text-[#CBD5E1]'
            }`}
          >
            English Guide
          </button>
        </div>
      </div>

      {/* Quick Formula Strip */}
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#121217] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl bg-[#0B0B0E] border border-white/10 p-3">
          <p className="text-[#94A3B8]">{lang === 'bn' ? 'ভরি ও গ্রাম' : 'Bhori & Gram'}</p>
          <p className="font-bold text-[#F8E7A6] mt-0.5">
            {lang === 'bn' ? '১ ভরি = ১১.৬৬৪ গ্রাম' : '1 Bhori = 11.664 g'}
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0E] border border-white/10 p-3">
          <p className="text-[#94A3B8]">{lang === 'bn' ? 'আনা-রতি-পয়েন্ট' : 'Traditional Units'}</p>
          <p className="font-bold text-[#F8E7A6] mt-0.5">
            {lang === 'bn'
              ? '১ ভরি = ১৬ আনা | ১ আনা = ৬ রতি = ৬০ পয়েন্ট'
              : '16 Ana = 96 Roti = 960 Point'}
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0E] border border-white/10 p-3">
          <p className="text-[#94A3B8]">{lang === 'bn' ? 'আন্তর্জাতিক আউন্স' : 'Troy Ounce'}</p>
          <p className="font-bold text-emerald-300 mt-0.5">
            {lang === 'bn' ? '১ আউন্স (1 oz) = ৩১.১০৩৫ গ্রাম' : '1 oz = 31.1035 g'}
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0E] border border-white/10 p-3">
          <p className="text-[#94A3B8]">{lang === 'bn' ? 'ক্রুড অয়েল ব্যারেল' : 'Crude Oil Barrel'}</p>
          <p className="font-bold text-amber-300 mt-0.5">
            {lang === 'bn' ? '১ ব্যারেল ≈ ১৫৯ লিটার (158.987 L)' : '1 Barrel ≈ 159 L (158.987 L)'}
          </p>
        </div>
      </div>

      {/* Step-by-Step Cards */}
      <div className="space-y-4">
        {GUIDE_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const title = lang === 'bn' ? sec.titleBn : sec.titleEn;
          const summary = lang === 'bn' ? sec.summaryBn : sec.summaryEn;
          const steps = lang === 'bn' ? sec.stepsBn : sec.stepsEn;
          const example = lang === 'bn' ? sec.exampleBn : sec.exampleEn;

          return (
            <section key={sec.id} className="gold-card rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#D4AF37]/15 text-[#E5C158] shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#F5EFE6]">{title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(sec.id)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1A1A22] hover:bg-[#D4AF37] text-[#F8E7A6] hover:text-[#0A0A0C] border border-[#D4AF37]/30 text-xs font-bold inline-flex items-center gap-1 w-fit transition cursor-pointer"
                >
                  <span>{lang === 'bn' ? 'এই পেজ খুলুন' : 'Open Section'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-sm text-[#CBD5E1] leading-relaxed">{summary}</p>

              <ul className="space-y-2 pt-1">
                {steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#E2E8F0]">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[#D4AF37]/20 text-[#F4D77B] text-[11px] font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ul>

              {example && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs sm:text-sm text-emerald-200">
                  {example}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Quick Install Reminder */}
      <div className="gold-card rounded-2xl p-5 flex items-start gap-3">
        <Smartphone className="w-5 h-5 text-[#E5C158] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#CBD5E1] space-y-1">
          <p className="font-bold text-[#F5EFE6]">
            {lang === 'bn'
              ? 'সহজ টিপস: এই অ্যাপটি ফোনে হোম স্ক্রিনে রেখে দিন'
              : 'Tip: Install this app on your Phone & Laptop'}
          </p>
          <p>
            {lang === 'bn'
              ? 'অ্যান্ড্রয়েড ফোনে Chrome → ⋮ মেনু → "Install app" বা "Add to Home screen" চাপলে এক ট্যাপেই খুলতে পারবেন এবং ইন্টারনেট ছাড়াও ক্যালকুলেটর ও কনভার্টার চালাতে পারবেন।'
              : 'In Android Chrome tap ⋮ → "Install app", or in Windows Chrome/Edge click the Install icon in the address bar to run offline anytime.'}
          </p>
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => onNavigate('financial')}
          className="text-xs text-[#94A3B8] hover:text-[#E5C158] inline-flex items-center gap-1 cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>
            {lang === 'bn' ? 'আর্থিক সারসংক্ষেপ দেখুন →' : 'Go to Financial Overview →'}
          </span>
        </button>
      </div>
    </div>
  );
};
