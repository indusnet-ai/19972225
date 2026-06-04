"use client";

import { useEffect, useState, useRef } from "react";
import { useChat } from "@ai-sdk/react";

interface Location {
  id: string;
  name: string;
  type: "WAREHOUSE" | "BRANCH";
}

interface Medicine {
  id: string;
  name: string;
  warehouseMaxCapacity: number;
}

interface InventoryItem {
  id: string;
  locationId: string;
  medicineId: string;
  currentQty: number;
  branchReorderThreshold: number;
  location: Location;
  medicine: Medicine;
}

interface Order {
  id: string;
  fromLocationId: string;
  toLocationId: string;
  medicineId: string;
  orderQty: number;
  status: "PENDING" | "SHIPPED" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  fromLocation: Location;
  toLocation: Location;
  medicine: Medicine;
}

const translations = {
  en: {
    "Pharmacy Asset Manager": "Pharmacy Asset Manager",
    "Real-time medicine inventory tracking, automated branch reordering & AI copilot": "Real-time medicine inventory tracking, automated branch reordering & AI copilot",
    "Ask Assistant": "Ask Assistant",
    "Refresh": "Refresh",
    "System Error": "System Error",
    "Warehouse A Stock": "Warehouse A Stock",
    "units": "units",
    "Total active central depot stock": "Total active central depot stock",
    "Low Stock Alerts": "Low Stock Alerts",
    "Branches with levels below threshold": "Branches with levels below threshold",
    "Pending Orders": "Pending Orders",
    "Restocking orders awaiting fulfillment": "Restocking orders awaiting fulfillment",
    "Simulate Dispensing": "Simulate Dispensing",
    "Select Location": "Select Location",
    "Select Medicine": "Select Medicine",
    "Quantity to Dispense": "Quantity to Dispense",
    "Dispense": "Dispense",
    "Processing...": "Processing...",
    "Reorder Alerts": "Reorder Alerts",
    "All branches maintain healthy stock levels.": "All branches maintain healthy stock levels.",
    "Stock vs Threshold": "Stock vs Threshold",
    "Pending Reorder Queue": "Pending Reorder Queue",
    "No pending reorder orders at this time.": "No pending reorder orders at this time.",
    "Medicine": "Medicine",
    "Target Branch": "Target Branch",
    "Qty": "Qty",
    "Status": "Status",
    "Actions": "Actions",
    "Fulfill & Restock": "Fulfill & Restock",
    "Restocking...": "Restocking...",
    "Stock Levels Matrix": "Stock Levels Matrix",
    "Loading stock records...": "Loading stock records...",
    "No inventory records found.": "No inventory records found.",
    "Stock": "Stock",
    "Threshold": "Threshold",
    "N/A": "N/A",
    "Critical": "Critical",
    "Healthy": "Healthy",
    "Pharmacy AI Copilot": "Pharmacy AI Copilot",
    "Welcome to your Pharmacy Copilot": "Welcome to your Pharmacy Copilot",
    "Ask me questions about stock, check reorder warnings, or ask me to dispense medicine directly!": "Ask me questions about stock, check reorder warnings, or ask me to dispense medicine directly!",
    "Which branches are currently below their reorder threshold?": "Which branches are currently below their reorder threshold?",
    "What is the stock level of Medicine a at Warehouse A?": "What is the stock level of Medicine a at Warehouse A?",
    "Dispense 25 units of Medicine c at Branch A2": "Dispense 25 units of Medicine c at Branch A2",
    "Ask anything...": "Ask anything...",
    "Running": "Running",
    "Thinking...": "Thinking...",
    "Location": "Location",
    "Branch": "Branch",
    "Warehouse": "Warehouse",
    "Voice Response": "Voice Response",
    "Voice command active": "Voice command active"
  },
  ta: {
    "Pharmacy Asset Manager": "மருந்தக சொத்து மேலாளர்",
    "Real-time medicine inventory tracking, automated branch reordering & AI copilot": "நிகழ்நேர மருந்து இருப்பு கண்காணிப்பு, தானியங்கி கிளை மறுவரிசைப்படுத்தல் மற்றும் AI கோபைலட்",
    "Ask Assistant": "உதவியாளரிடம் கேளுங்கள்",
    "Refresh": "புதுப்பி",
    "System Error": "கணினி பிழை",
    "Warehouse A Stock": "மத்திய கிடங்கு A இருப்பு",
    "units": "அலகுகள்",
    "Total active central depot stock": "மொத்த செயலில் உள்ள மத்திய கிடங்கு இருப்பு",
    "Low Stock Alerts": "குறைந்த இருப்பு எச்சரிக்கைகள்",
    "Branches with levels below threshold": "வரம்புக்குக் கீழே உள்ள கிளைகள்",
    "Pending Orders": "நிலுவையில் உள்ள ஆர்டர்கள்",
    "Restocking orders awaiting fulfillment": "நிறைவேற்றலுக்காக காத்திருக்கும் மறுஅளவிலான ஆர்டர்கள்",
    "Simulate Dispensing": "விநியோகத்தை உருவகப்படுத்து",
    "Select Location": "இடத்தைத் தேர்ந்தெடு",
    "Select Medicine": "மருந்தைத் தேர்ந்தெடு",
    "Quantity to Dispense": "விநியோகிக்க வேண்டிய அளவு",
    "Dispense": "விநியோகி",
    "Processing...": "செயலாக்கப்படுகிறது...",
    "Reorder Alerts": "மறுவரிசை எச்சரிக்கைகள்",
    "All branches maintain healthy stock levels.": "அனைத்து கிளைகளும் ஆரோக்கியமான இருப்பு அளவை பராமரிக்கின்றன.",
    "Stock vs Threshold": "இருப்பு மற்றும் வரம்பு",
    "Pending Reorder Queue": "நிலுவையில் உள்ள மறுவரிசை வரிசை",
    "No pending reorder orders at this time.": "தற்போது நிலுவையில் உள்ள மறுவரிசை ஆர்டர்கள் ஏதுமில்லை.",
    "Medicine": "மருந்து",
    "Target Branch": "இலக்கு கிளை",
    "Qty": "அளவு",
    "Status": "நிலை",
    "Actions": "செயல்கள்",
    "Fulfill & Restock": "நிறைவேற்று & மறுதொடக்கம் செய்",
    "Restocking...": "இருப்பு சேர்க்கப்படுகிறது...",
    "Stock Levels Matrix": "இருப்பு நிலைகளின் அட்டவணை",
    "Loading stock records...": "இருப்பு பதிவுகள் ஏற்றப்படுகின்றன...",
    "No inventory records found.": "இருப்பு பதிவுகள் எதுவும் இல்லை.",
    "Stock": "இருப்பு",
    "Threshold": "வரம்பு",
    "N/A": "பொருந்தாது",
    "Critical": "அபாயகரமானது",
    "Healthy": "ஆரோக்கியமானது",
    "Pharmacy AI Copilot": "மருந்தக AI கோபைலட்",
    "Welcome to your Pharmacy Copilot": "உங்கள் மருந்தக கோபைலட்டிற்கு வரவேற்பு",
    "Ask me questions about stock, check reorder warnings, or ask me to dispense medicine directly!": "இருப்பு பற்றிய கேள்விகளைக் கேளுங்கள், மறுவரிசை எச்சரிக்கைகளைச் சரிபார்க்கவும் அல்லது மருந்தை நேரடியாக விநியோகிக்கக் கேட்கவும்!",
    "Which branches are currently below their reorder threshold?": "தற்போது எந்த கிளைகள் மறுவரிசை வரம்பிற்குக் கீழே உள்ளன?",
    "What is the stock level of Medicine a at Warehouse A?": "மத்திய கிடங்கு A இல் மருந்து a இன் இருப்பு அளவு என்ன?",
    "Dispense 25 units of Medicine c at Branch A2": "கிளை A2 இல் மருந்து c இன் 25 அலகுகளை விநியோகிக்கவும்",
    "Ask anything...": "எது வேண்டுமானாலும் கேளுங்கள்...",
    "Running": "செயலாக்கப்படுகிறது",
    "Thinking...": "சிந்திக்கிறது...",
    "Location": "இடம்",
    "Branch": "கிளை",
    "Warehouse": "மத்திய கிடங்கு",
    "Voice Response": "குரல் வெளியீடு",
    "Voice command active": "குரல் கட்டளை செயலில் உள்ளது"
  },
  zh: {
    "Pharmacy Asset Manager": "药房资产管理器",
    "Real-time medicine inventory tracking, automated branch reordering & AI copilot": "实时药品库存跟踪、自动分店补货和 AI 助手",
    "Ask Assistant": "咨询助手",
    "Refresh": "刷新",
    "System Error": "系统错误",
    "Warehouse A Stock": "中央仓库 A 库存",
    "units": "单位",
    "Total active central depot stock": "活跃的中央仓库总库存",
    "Low Stock Alerts": "低库存警报",
    "Branches with levels below threshold": "库存低于阈值的分店",
    "Pending Orders": "待处理订单",
    "Restocking orders awaiting fulfillment": "等待履行的补货订单",
    "Simulate Dispensing": "模拟配药",
    "Select Location": "选择位置",
    "Select Medicine": "选择药品",
    "Quantity to Dispense": "配药数量",
    "Dispense": "配药",
    "Processing...": "处理中...",
    "Reorder Alerts": "补货警报",
    "All branches maintain healthy stock levels.": "所有分店库存水平均保持健康。",
    "Stock vs Threshold": "库存 vs 阈值",
    "Pending Reorder Queue": "待处理补货队列",
    "No pending reorder orders at this time.": "目前没有待处理的补货订单。",
    "Medicine": "药品",
    "Target Branch": "目标分店",
    "Qty": "数量",
    "Status": "状态",
    "Actions": "操作",
    "Fulfill & Restock": "履行并补货",
    "Restocking...": "补货中...",
    "Stock Levels Matrix": "库存水平矩阵",
    "Loading stock records...": "正在加载库存记录...",
    "No inventory records found.": "未找到库存记录。",
    "Stock": "库存",
    "Threshold": "阈值",
    "N/A": "不适用",
    "Critical": "临界（低于阈值）",
    "Healthy": "健康",
    "Pharmacy AI Copilot": "药房 AI 助手",
    "Welcome to your Pharmacy Copilot": "欢迎使用您的药房 AI 助手",
    "Ask me questions about stock, check reorder warnings, or ask me to dispense medicine directly!": "向我询问库存、检查补货警告，或直接要求我配药！",
    "Which branches are currently below their reorder threshold?": "目前哪些分店低于补货阈值？",
    "What is the stock level of Medicine a at Warehouse A?": "中央仓库 A 中药品 a 的库存是多少？",
    "Dispense 25 units of Medicine c at Branch A2": "在分店 A2 配发 25 单位的药品 c",
    "Ask anything...": "输入您的问题...",
    "Running": "正在运行",
    "Thinking...": "正在思考...",
    "Location": "位置",
    "Branch": "分店",
    "Warehouse": "中央仓库",
    "Voice Response": "语音回复",
    "Voice command active": "语音指令已激活"
  }
};

export default function Dashboard() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UI Panels
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Dispense Form State
  const [dispenseLocationId, setDispenseLocationId] = useState("");
  const [dispenseMedicineId, setDispenseMedicineId] = useState("");
  const [dispenseQty, setDispenseQty] = useState<number>(10);
  const [dispenseLoading, setDispenseLoading] = useState(false);
  const [dispenseStatus, setDispenseStatus] = useState<{
    success: boolean;
    message: string;
    reorderTriggered?: boolean;
    order?: Order;
  } | null>(null);

  // Fulfill State
  const [fulfillLoading, setFulfillLoading] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const [lang, setLang] = useState<"en" | "ta" | "zh">("en");
  const t = (key: string) => {
    return translations[lang][key as keyof typeof translations["en"]] || key;
  };

  const fetchData = async () => {
    try {
      const [invRes, orderRes] = await Promise.all([
        fetch("/api/inventory"),
        fetch("/api/orders?status=PENDING"),
      ]);

      const invData = await invRes.json();
      const orderData = await orderRes.json();

      if (!invData.success) throw new Error(invData.error || "Failed to load inventory");
      if (!orderData.success) throw new Error(orderData.error || "Failed to load orders");

      setInventory(invData.inventory);
      setOrders(orderData.orders);

      // Set default form values if not already selected
      if (invData.inventory.length > 0) {
        const uniqueLocations = Array.from(
          new Map(invData.inventory.map((item: InventoryItem) => [item.location.id, item.location])).values()
        ) as Location[];
        const uniqueMedicines = Array.from(
          new Map(invData.inventory.map((item: InventoryItem) => [item.medicine.id, item.medicine])).values()
        ) as Medicine[];

        if (uniqueLocations.length > 0 && !dispenseLocationId) {
          setDispenseLocationId(uniqueLocations[0].id);
        }
        if (uniqueMedicines.length > 0 && !dispenseMedicineId) {
          setDispenseMedicineId(uniqueMedicines[0].id);
        }
      }

      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while fetching dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Vercel AI SDK 5.0+ hook setup (requires manual input management)
  const [chatInput, setChatInput] = useState("");
  
  // Voice output states and ref
  const [isVoiceOutputEnabled, setIsVoiceOutputEnabled] = useState(false);
  const voiceOutputRef = useRef(false);

  useEffect(() => {
    voiceOutputRef.current = isVoiceOutputEnabled;
  }, [isVoiceOutputEnabled]);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    // Stop any ongoing speech to avoid overlap
    window.speechSynthesis.cancel();

    // Remove markdown characters and links for natural reading
    const cleanText = text
      .replace(/[*#_`~]/g, "")
      .replace(/\[.*?\]\(.*?\)/g, "")
      .replace(/:/g, " ");

    const utterance = new SpeechSynthesisUtterance(cleanText);

    if (lang === "ta") {
      utterance.lang = "ta-SG";
    } else if (lang === "zh") {
      utterance.lang = "zh-SG";
    } else {
      utterance.lang = "en-SG";
    }

    // Attempt to set a native matching voice on the system
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(v => v.lang.toLowerCase().startsWith(utterance.lang.toLowerCase()));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    window.speechSynthesis.speak(utterance);
  };

  const { messages, sendMessage, status } = useChat({
    onFinish: ({ message }) => {
      // Refresh inventory stock values whenever the AI completes its tool calls/responses
      fetchData();

      // Audibly read out the assistant response if voice output is active
      if (voiceOutputRef.current && message) {
        const msg = message as any;
        let textToSpeak = "";
        if (msg.parts) {
          textToSpeak = msg.parts
            .filter((part: any) => part.type === "text")
            .map((part: any) => part.text)
            .join(" ");
        }
        if (!textToSpeak) {
          textToSpeak = msg.content || msg.text || "";
        }
        if (textToSpeak) {
          speakText(textToSpeak);
        }
      }
    },
  });

  // Voice Speech Recognition Setup
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const accumulatedTranscriptRef = useRef<string>("");
  const shouldSubmitOnEndRef = useRef<boolean>(false);

  const toggleListening = () => {
    // If we trigger the listening, cancel any ongoing TTS output so user can speak
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (isListening) {
      shouldSubmitOnEndRef.current = true;
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = typeof window !== "undefined"
      ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
      : null;

    if (!SpeechRecognition) {
      alert(lang === "ta" 
        ? "இந்த உலாவியில் குரல் தட்டச்சு ஆதரிக்கப்படவில்லை. தயவுசெய்து கூகுள் குரோம் அல்லது எட்ஜ் பயன்படுத்தவும்." 
        : lang === "zh"
          ? "您的浏览器不支持语音识别。请使用 Google Chrome 或 Edge。"
          : "Speech recognition is not supported in this browser. Please try Google Chrome or Microsoft Edge.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;

      // Set speech language based on currently selected language
      if (lang === "ta") {
        recognition.lang = "ta-SG"; // Tamil (Singapore)
      } else if (lang === "zh") {
        recognition.lang = "zh-SG"; // Mandarin (Singapore)
      } else {
        recognition.lang = "en-SG"; // English (Singapore)
      }

      accumulatedTranscriptRef.current = "";
      shouldSubmitOnEndRef.current = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        shouldSubmitOnEndRef.current = false;
        if (event.error === "not-allowed") {
          alert(lang === "ta" 
            ? "ஒலிவாங்கி அனுமதி மறுக்கப்பட்டது. தயவுசெய்து ஒலிவாங்கி அணுகலை அனுமதிக்கவும்." 
            : lang === "zh"
              ? "麦克风访问被拒绝。请允许麦克风权限以使用语音指令。"
              : "Microphone permission denied. Please allow microphone access to use voice commands.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (shouldSubmitOnEndRef.current) {
          const finalText = accumulatedTranscriptRef.current.trim();
          if (finalText) {
            sendMessage({ text: finalText }, { body: { language: lang } });
            setChatInput("");
            // Auto-enable voice response to match user speaking action
            setIsVoiceOutputEnabled(true);
          }
          shouldSubmitOnEndRef.current = false;
        }
      };

      recognition.onresult = (event: any) => {
        let resultText = "";
        for (let i = 0; i < event.results.length; i++) {
          resultText += event.results[i][0].transcript;
        }
        setChatInput(resultText);
        accumulatedTranscriptRef.current = resultText;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setIsListening(false);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    // Cancel TTS when manually submitting a new message
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    sendMessage({ text: chatInput }, { body: { language: lang } });
    setChatInput("");
  };

  const isChatLoading = status === "submitted" || status === "streaming";

  // Auto-scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isChatLoading]);

  const handleDispenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispenseLocationId || !dispenseMedicineId || dispenseQty <= 0) {
      alert(lang === "ta" ? "தயவுசெய்து அனைத்து படிவ மதிப்புகளையும் சரியாக நிரப்பவும்." : lang === "zh" ? "请正确填写所有表单数值。" : "Please fill all form values correctly.");
      return;
    }

    setDispenseLoading(true);
    setDispenseStatus(null);

    try {
      const response = await fetch("/api/inventory/dispense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: dispenseLocationId,
          medicineId: dispenseMedicineId,
          qty: dispenseQty,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Dispensing failed");
      }

      setDispenseStatus({
        success: true,
        message: lang === "ta"
          ? `${dispenseQty} அலகுகள் வெற்றிகரமாக விநியோகிக்கப்பட்டது. புதிய இருப்பு: ${data.inventory.currentQty}`
          : lang === "zh"
            ? `成功配药 ${dispenseQty} 单位。新库存：${data.inventory.currentQty}`
            : `Successfully dispensed ${dispenseQty} units. New Stock: ${data.inventory.currentQty}`,
        reorderTriggered: data.reorderTriggered,
        order: data.order,
      });

      await fetchData();
    } catch (err: any) {
      setDispenseStatus({
        success: false,
        message: err.message || (lang === "ta" ? "விநியோகத்தின் போது ஒரு பிழை ஏற்பட்டது." : lang === "zh" ? "配药过程中发生错误。" : "An error occurred during dispensing."),
      });
    } finally {
      setDispenseLoading(false);
    }
  };

  const handleFulfillOrder = async (orderId: string) => {
    setFulfillLoading(orderId);
    try {
      const response = await fetch("/api/orders/fulfill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Fulfillment failed");
      }

      alert(lang === "ta" ? "இருப்பு வெற்றிகரமாக சேர்க்கப்பட்டது! இருப்பு நிலைகள் புதுப்பிக்கப்பட்டுள்ளன." : lang === "zh" ? "补货成功！库存水平已更新。" : "Restocked successfully! Stock levels updated.");
      await fetchData();
    } catch (err: any) {
      alert(lang === "ta" ? `பிழை: ${err.message}` : lang === "zh" ? `错误: ${err.message}` : `Error: ${err.message}`);
    } finally {
      setFulfillLoading(null);
    }
  };

  const locations = Array.from(
    new Map(inventory.map((item) => [item.locationId, item.location])).values()
  ).sort((a, b) => a.name.localeCompare(b.name));

  const medicines = Array.from(
    new Map(inventory.map((item) => [item.medicineId, item.medicine])).values()
  ).sort((a, b) => a.name.localeCompare(b.name));

  const warehouseStockCount = inventory
    .filter((item) => item.location.type === "WAREHOUSE")
    .reduce((sum, item) => sum + item.currentQty, 0);

  const activeAlerts = inventory.filter((item) => {
    const threshold = item.location.type === "WAREHOUSE"
      ? (item.medicine.warehouseMaxCapacity * 0.2)
      : item.branchReorderThreshold;
    return item.currentQty < threshold;
  });

  const inventoryByLocation = inventory.reduce((groups: Record<string, InventoryItem[]>, item) => {
    const locName = item.location.name;
    if (!groups[locName]) groups[locName] = [];
    groups[locName].push(item);
    return groups;
  }, {});

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#edf9fa] via-white to-[#d4f1f3]/50 text-[#292929] font-sans p-6 sm:p-10 relative overflow-x-hidden selection:bg-[#0e7d94] selection:text-white">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-[#0e7d94]/15 pb-6 mb-8 gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <img 
            src="/nuffield_logo.png" 
            alt="Nuffield Dental" 
            className="h-12 object-contain bg-[#151718] px-4 py-2 rounded-2xl border border-[#0e7d94]/20 shadow-md shrink-0 self-start"
          />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[#0e7d94] to-[#229eb9] bg-clip-text text-transparent">
              {t("Pharmacy Asset Manager")}
            </h1>
            <p className="text-[#292929]/70 text-sm mt-1">
              {t("Real-time medicine inventory tracking, automated branch reordering & AI copilot")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as any)}
            className="bg-white border border-[#0e7d94]/30 hover:border-[#0e7d94] rounded-full text-xs px-4 py-2 text-[#292929] outline-none cursor-pointer focus:ring-2 focus:ring-[#0e7d94]/20 transition-all font-semibold shadow-sm shadow-[#0e7d94]/2"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="zh">简体中文 (Singapore)</option>
          </select>
          <a
            href="/procurement"
            className="bg-white border border-[#0e7d94]/20 hover:border-[#0e7d94]/50 hover:bg-[#edf9fa]/30 text-[#0e7d94] font-semibold px-5 py-2 rounded-full text-sm transition-all duration-150 flex items-center gap-2 cursor-pointer shadow-sm shadow-[#0e7d94]/2"
          >
            <svg className="w-4 h-4 text-[#0e7d94]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
            Procurement Panel
          </a>
          <button
            onClick={() => setIsChatOpen(true)}
            className="bg-[#0e7d94] hover:bg-[#229db9] text-white font-semibold px-5 py-2 rounded-full text-sm transition-all duration-150 flex items-center gap-2 cursor-pointer shadow-lg shadow-[#0e7d94]/15 hover:shadow-xl hover:scale-[1.01] active:scale-95"
          >
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {t("Ask Assistant")}
          </button>
          <button
            onClick={fetchData}
            disabled={loading}
            className="bg-white border border-[#0e7d94]/20 hover:border-[#0e7d94]/50 hover:bg-[#edf9fa]/30 text-[#292929]/80 px-5 py-2 rounded-full text-sm transition-all duration-150 flex items-center gap-2 cursor-pointer disabled:opacity-50 font-semibold shadow-sm shadow-[#0e7d94]/2"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-[#0e7d94] border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4 text-[#0e7d94]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3m0 0l3 3m-3-3v12" />
              </svg>
            )}
            {t("Refresh")}
          </button>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <div className="mb-8 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start gap-3 shadow-sm">
          <svg className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <h4 className="font-bold text-rose-900">{t("System Error")}</h4>
            <p className="text-rose-700 text-sm mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* KPI Section */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
        <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 relative overflow-hidden shadow-md shadow-[#0e7d94]/3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#0e7d94]/8">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#0e7d94]/5 rounded-full blur-2xl pointer-events-none" />
          <div className="text-[#292929]/65 text-xs font-bold tracking-wide uppercase">{t("Warehouse A Stock")}</div>
          <div className="text-4xl font-extrabold text-[#0e7d94] mt-2">{loading ? "..." : warehouseStockCount} {t("units")}</div>
          <p className="text-[#292929]/50 text-xs mt-2">{t("Total active central depot stock")}</p>
        </div>

        <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 relative overflow-hidden shadow-md shadow-[#0e7d94]/3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#0e7d94]/8">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="text-[#292929]/65 text-xs font-bold tracking-wide uppercase">{t("Low Stock Alerts")}</div>
          <div className={`text-4xl font-extrabold mt-2 ${activeAlerts.length > 0 ? "text-rose-600" : "text-emerald-600"}`}>
            {loading ? "..." : activeAlerts.length}
          </div>
          <p className="text-[#292929]/50 text-xs mt-2">{t("Branches with levels below threshold")}</p>
        </div>

        <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 relative overflow-hidden shadow-md shadow-[#0e7d94]/3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#0e7d94]/8">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="text-[#292929]/65 text-xs font-bold tracking-wide uppercase">{t("Pending Orders")}</div>
          <div className="text-4xl font-extrabold text-amber-600 mt-2">{loading ? "..." : orders.length}</div>
          <p className="text-[#292929]/50 text-xs mt-2">{t("Restocking orders awaiting fulfillment")}</p>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Interactive Dispenser & Alerts */}
        <div className="lg:col-span-1 space-y-8">
          {/* Interactive Dispenser */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/5 relative">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">{t("Simulate Dispensing")}</h2>
            <form onSubmit={handleDispenseSubmit} className="space-y-4">
              <div>
                <label className="block text-[#292929]/60 text-[10px] font-bold uppercase tracking-wider mb-1">{t("Select Location")}</label>
                <select
                  value={dispenseLocationId}
                  onChange={(e) => setDispenseLocationId(e.target.value)}
                  className="w-full bg-[#edf9fa]/30 border border-[#0e7d94]/25 hover:border-[#0e7d94]/55 rounded-xl p-2.5 text-sm text-[#292929] outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all cursor-pointer font-semibold"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} {loc.type === "WAREHOUSE" ? `(${t("Warehouse")})` : `(${t("Branch")})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#292929]/60 text-[10px] font-bold uppercase tracking-wider mb-1">{t("Select Medicine")}</label>
                <select
                  value={dispenseMedicineId}
                  onChange={(e) => setDispenseMedicineId(e.target.value)}
                  className="w-full bg-[#edf9fa]/30 border border-[#0e7d94]/25 hover:border-[#0e7d94]/55 rounded-xl p-2.5 text-sm text-[#292929] outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all cursor-pointer font-semibold"
                >
                  {medicines.map((med) => (
                    <option key={med.id} value={med.id}>
                      {med.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#292929]/60 text-[10px] font-bold uppercase tracking-wider mb-1">{t("Quantity to Dispense")}</label>
                <input
                  type="number"
                  min="1"
                  value={dispenseQty}
                  onChange={(e) => setDispenseQty(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#edf9fa]/30 border border-[#0e7d94]/25 hover:border-[#0e7d94]/55 rounded-xl p-2.5 text-sm text-[#292929] outline-none focus:ring-2 focus:ring-[#0e7d94]/20 transition-all font-mono font-bold"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={dispenseLoading || loading}
                className="w-full bg-[#0e7d94] hover:bg-[#229db9] active:bg-[#0a5e70] text-white text-sm font-bold py-2.5 rounded-full transition-all duration-150 cursor-pointer disabled:opacity-50 shadow-md shadow-[#0e7d94]/15"
              >
                {dispenseLoading ? t("Processing...") : t("Dispense")}
              </button>
            </form>

            {dispenseStatus && (
              <div className={`mt-4 p-3 rounded-xl border text-xs leading-relaxed ${
                dispenseStatus.success
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}>
                {dispenseStatus.message}
                {dispenseStatus.reorderTriggered && dispenseStatus.order && (
                  <div className="mt-2 pt-2 border-t border-emerald-200 text-amber-700 font-bold">
                    ⚠️ Stock dropped below threshold! Automated reorder triggered:
                    <div className="mt-1 font-mono text-[10px] text-[#292929]/80">
                      Order ID: {dispenseStatus.order.id.slice(0, 8)}...<br/>
                      Reorder Quantity: {dispenseStatus.order.orderQty} units
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Active Warnings Panel */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/5">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">{t("Reorder Alerts")}</h2>
            {activeAlerts.length === 0 ? (
              <p className="text-[#292929]/50 text-sm py-4 text-center">{t("All branches maintain healthy stock levels.")}</p>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {activeAlerts.map((item) => (
                  <div key={item.id} className="p-3 bg-rose-50 border border-rose-200/60 rounded-xl flex items-center justify-between gap-4 transition-all hover:bg-rose-100/30 shadow-sm">
                    <div>
                      <div className="font-bold text-rose-950 text-sm">{item.location.name}</div>
                      <div className="text-[#292929]/70 text-xs mt-0.5">{item.medicine.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-rose-600 font-extrabold text-sm">
                        {item.currentQty} / {item.location.type === "WAREHOUSE" ? Math.round(item.medicine.warehouseMaxCapacity * 0.2) : item.branchReorderThreshold}
                      </div>
                      <div className="text-[9px] text-[#292929]/40 font-bold uppercase tracking-wider mt-0.5">{t("Stock vs Threshold")}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Stock Grid & Pending Orders Queue */}
        <div className="lg:col-span-2 space-y-8">
          {/* Pending Orders Queue */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/5">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">{t("Pending Reorder Queue")}</h2>
            {orders.length === 0 ? (
              <div className="p-8 text-center text-[#292929]/50 text-sm border border-dashed border-[#0e7d94]/20 rounded-xl bg-[#edf9fa]/20">
                {t("No pending reorder orders at this time.")}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#0e7d94]/15 text-[#292929]/65 text-[10px] font-bold uppercase tracking-wider bg-[#edf9fa]/30">
                      <th className="py-3 px-4">{t("Medicine")}</th>
                      <th className="py-3 px-4">{t("Target Branch")}</th>
                      <th className="py-3 px-4">{t("Qty")}</th>
                      <th className="py-3 px-4">{t("Status")}</th>
                      <th className="py-3 px-4 text-right">{t("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id} className="border-b border-[#0e7d94]/10 hover:bg-[#edf9fa]/10 transition-all text-sm">
                        <td className="py-3.5 px-4 font-bold text-[#292929]">{order.medicine.name}</td>
                        <td className="py-3.5 px-4 text-[#292929]/80">{order.toLocation.name}</td>
                        <td className="py-3.5 px-4 font-mono font-extrabold text-[#0e7d94]">{order.orderQty}</td>
                        <td className="py-3.5 px-4">
                          <span className="bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                            {order.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleFulfillOrder(order.id)}
                            disabled={fulfillLoading === order.id}
                            className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-full shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50"
                          >
                            {fulfillLoading === order.id ? t("Restocking...") : t("Fulfill & Restock")}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detailed Inventory Levels */}
          <div className="bg-white border border-[#0e7d94]/15 rounded-2xl p-6 shadow-md shadow-[#0e7d94]/5">
            <h2 className="text-base font-extrabold text-[#0e7d94] mb-4 tracking-tight border-b border-[#0e7d94]/10 pb-2">{t("Stock Levels Matrix")}</h2>
            {loading ? (
              <div className="flex flex-col items-center justify-center p-12 gap-4">
                <span className="w-8 h-8 border-4 border-[#0e7d94] border-t-transparent rounded-full animate-spin" />
                <span className="text-[#292929]/60 text-sm font-semibold">{t("Loading stock records...")}</span>
              </div>
            ) : Object.keys(inventoryByLocation).length === 0 ? (
              <p className="text-[#292929]/50 text-sm py-4 text-center">{t("No inventory records found.")}</p>
            ) : (
              <div className="space-y-6">
                {Object.entries(inventoryByLocation).map(([locName, items]) => {
                  const isWarehouse = items[0].location.type === "WAREHOUSE";
                  return (
                    <div key={locName} className="border border-[#0e7d94]/15 rounded-xl overflow-hidden shadow-sm bg-[#edf9fa]/5">
                      <div className="bg-[#edf9fa]/60 px-4 py-3 border-b border-[#0e7d94]/15 flex items-center justify-between">
                        <h3 className="font-extrabold text-sm text-[#0e7d94]">{locName}</h3>
                        <span className={`text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          isWarehouse
                            ? "bg-[#0e7d94]/10 border border-[#0e7d94]/30 text-[#0e7d94]"
                            : "bg-[#229eb9]/10 border border-[#229eb9]/30 text-[#229eb9]"
                        }`}>
                          {isWarehouse ? t("Warehouse") : t("Branch")}
                        </span>
                      </div>

                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-white border-b border-[#0e7d94]/10 text-[#292929]/55 text-[9px] font-bold uppercase tracking-wider">
                            <th className="py-2 px-4">{t("Medicine")}</th>
                            <th className="py-2 px-4 text-center">{t("Stock")}</th>
                            <th className="py-2 px-4 text-center">{t("Threshold")}</th>
                            <th className="py-2 px-4 text-right">{t("Status")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item) => {
                            const threshold = isWarehouse 
                              ? Math.round(item.medicine.warehouseMaxCapacity * 0.2) 
                              : item.branchReorderThreshold;
                            const isLow = item.currentQty < threshold;
                            return (
                              <tr key={item.id} className="border-b border-[#0e7d94]/10 text-sm hover:bg-[#edf9fa]/20 transition-colors bg-white">
                                <td className="py-3 px-4 font-semibold text-[#292929]/80">{item.medicine.name}</td>
                                <td className={`py-3 px-4 text-center font-mono font-extrabold ${isLow ? "text-rose-600" : "text-[#292929]"}`}>
                                  {item.currentQty}
                                </td>
                                <td className="py-3 px-4 text-center font-mono text-[#292929]/50">
                                  {threshold}
                                </td>
                                <td className="py-3 px-4 text-right font-semibold">
                                  {isLow ? (
                                    <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                                      {t("Critical")}
                                    </span>
                                  ) : (
                                    <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                                      {t("Healthy")}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Action Button for Chat */}
      <button
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#0e7d94] hover:bg-[#229db8] text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer z-40 border border-[#0e7d94]/20 group shadow-[#0e7d94]/20"
      >
        <svg className="w-6 h-6 text-white group-hover:rotate-12 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </button>

      {/* Chat Slide-Out Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-[450px] max-w-full bg-white border-l border-[#0e7d94]/20 shadow-2xl flex flex-col z-50 transform transition-transform duration-300 ease-in-out ${
          isChatOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Chat Header */}
        <div className="h-16 border-b border-[#0e7d94]/15 px-6 flex items-center justify-between bg-[#edf9fa]">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="font-extrabold text-sm text-[#0e7d94]">{t("Pharmacy AI Copilot")}</h3>
          </div>
          <button
            onClick={() => {
              setIsChatOpen(false);
              if (recognitionRef.current) {
                recognitionRef.current.stop();
              }
            }}
            className="text-[#292929]/70 hover:text-rose-600 p-1.5 rounded-lg hover:bg-[#0e7d94]/10 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#edf9fa]/10">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 gap-4">
              <div className="w-12 h-12 bg-[#0e7d94]/10 border border-[#0e7d94]/20 text-[#0e7d94] rounded-2xl flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h4 className="font-extrabold text-[#292929] text-sm">{t("Welcome to your Pharmacy Copilot")}</h4>
                <p className="text-xs text-[#292929]/60 max-w-[280px] mt-1.5 leading-relaxed font-semibold">
                  {t("Ask me questions about stock, check reorder warnings, or ask me to dispense medicine directly!")}
                </p>
              </div>
              <div className="mt-4 flex flex-col gap-2 w-full max-w-[300px]">
                <button
                  type="button"
                  onClick={() => setChatInput(t("Which branches are currently below their reorder threshold?"))}
                  className="bg-white border border-[#0e7d94]/20 hover:border-[#0e7d94] p-2.5 text-left rounded-xl text-[10px] text-[#292929]/75 transition-all truncate cursor-pointer shadow-sm shadow-[#0e7d94]/2 font-semibold"
                >
                  💡 "{t("Which branches are currently below their reorder threshold?")}"
                </button>
                <button
                  type="button"
                  onClick={() => setChatInput(t("What is the stock level of Medicine a at Warehouse A?"))}
                  className="bg-white border border-[#0e7d94]/20 hover:border-[#0e7d94] p-2.5 text-left rounded-xl text-[10px] text-[#292929]/75 transition-all truncate cursor-pointer shadow-sm shadow-[#0e7d94]/2 font-semibold"
                >
                  💡 "{t("What is the stock level of Medicine a at Warehouse A?")}"
                </button>
                <button
                  type="button"
                  onClick={() => setChatInput(t("Dispense 25 units of Medicine c at Branch A2"))}
                  className="bg-white border border-[#0e7d94]/20 hover:border-[#0e7d94] p-2.5 text-left rounded-xl text-[10px] text-[#292929]/75 transition-all truncate cursor-pointer shadow-sm shadow-[#0e7d94]/2 font-semibold"
                >
                  💡 "{t("Dispense 25 units of Medicine c at Branch A2")}"
                </button>
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div key={message.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? "bg-[#0e7d94] text-white rounded-br-none shadow-sm shadow-[#0e7d94]/15"
                        : "bg-white text-[#292929] border border-[#0e7d94]/15 rounded-2xl rounded-bl-none shadow-sm shadow-[#0e7d94]/2"
                    }`}
                  >
                    {message.parts.map((part, index) => {
                      if (part.type === "text") {
                        return <span key={index}>{part.text}</span>;
                      }
                      if (part.type.startsWith("tool-")) {
                        return <span key={index} className="text-[#0e7d94] italic block font-semibold">{t("Running")} {(part as any).toolName || "action"}...</span>;
                      }
                      return null;
                    })}
                  </div>
                </div>
              );
            })
          )}
          {isChatLoading && (
            <div className="flex justify-start">
              <div className="bg-white text-[#292929]/65 border border-[#0e7d94]/15 rounded-2xl rounded-bl-none px-4 py-2.5 text-xs flex items-center gap-2 shadow-sm shadow-[#0e7d94]/2">
                <span className="w-1.5 h-1.5 bg-[#0e7d94] rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-[#0e7d94] rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-[#0e7d94] rounded-full animate-bounce" />
                {t("Thinking...")}
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Chat Input Form */}
        <form onSubmit={handleChatSubmit} className="p-4 border-t border-[#0e7d94]/15 bg-[#edf9fa]">
          <div className="flex gap-2 bg-white rounded-full p-1.5 border border-[#0e7d94]/30 focus-within:border-[#0e7d94] focus-within:ring-2 focus-within:ring-[#0e7d94]/20 transition-all">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={t("Ask anything...")}
              className="flex-1 bg-transparent text-xs text-[#292929] px-3.5 py-1.5 outline-none font-semibold"
            />
            <button
              type="button"
              onClick={toggleListening}
              className={`p-2 rounded-full transition-all duration-150 cursor-pointer shrink-0 w-8 h-8 flex items-center justify-center ${
                isListening
                  ? "bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/20"
                  : "text-[#0e7d94] hover:bg-[#edf9fa] bg-transparent"
              }`}
              title={lang === "ta" ? "குரல் தட்டச்சு" : lang === "zh" ? "语音输入" : "Voice typing"}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setIsVoiceOutputEnabled(!isVoiceOutputEnabled)}
              className={`p-2 rounded-full transition-all duration-150 cursor-pointer shrink-0 w-8 h-8 flex items-center justify-center ${
                isVoiceOutputEnabled
                  ? "bg-[#0e7d94]/15 text-[#0e7d94] border border-[#0e7d94]/20"
                  : "text-gray-400 hover:bg-[#edf9fa] bg-transparent"
              }`}
              title={t("Voice Response")}
            >
              {isVoiceOutputEnabled ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M12 18.75V5.25L7.75 9H4.5A1.5 1.5 0 003 10.5v3a1.5 1.5 0 001.5 1.5h3.25L12 18.75z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
              )}
            </button>
            <button
              type="submit"
              disabled={isChatLoading || !chatInput.trim()}
              className="bg-[#0e7d94] hover:bg-[#229db9] active:bg-[#0a5e70] text-white p-2 rounded-full transition-colors cursor-pointer disabled:opacity-50 shrink-0 w-8 h-8 flex items-center justify-center"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
