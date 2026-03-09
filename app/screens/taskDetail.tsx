import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, SafeAreaView, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, KeyboardAvoidingView, Platform,
  Alert, Modal, TouchableWithoutFeedback, Animated, Dimensions,
  PanResponder, Vibration,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

const { width } = Dimensions.get("window");
const TASKS_KEY      = "MY_LIST_TASKS";
const CATEGORIES_KEY = "MY_LIST_CATEGORIES";

type Subtask    = { id: string; text: string; completed: boolean };
type Attachment = { id: string; name: string; uri: string; type: string };

const CLOCK_R   = 120; 
const HOUR_R    = 76;  
const INNER_R   = 46;  
const MIN_R     = 96;  

function TimeModal({ visible, value, onConfirm, onCancel }: {
  visible: boolean;
  value: string;          
  onConfirm: (t: string) => void;
  onCancel: () => void;
}) {
  const now   = new Date();
  const initH = value ? parseInt(value.split(":")[0]) : now.getHours();
  const initM = value ? parseInt(value.split(":")[1]) : now.getMinutes();

  const [inputMode, setInputMode] = useState<"clock"|"keyboard">("clock"); 
  const [typedH, setTypedH]       = useState("");   
  const [typedM, setTypedM]       = useState("");   
  const [focusField, setFocusField] = useState<"hour"|"minute">("hour");
  const hourInputRef   = useRef<TextInput>(null);
  const minuteInputRef = useRef<TextInput>(null);

  const [mode,   setMode]   = useState<"hour"|"minute">("hour");
  const [hour,   setHour]   = useState(initH);
  const [minute, setMinute] = useState(initM);
  const clockRef            = useRef<View>(null);
  const [clockPos, setClockPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (visible) {
      const h = value ? parseInt(value.split(":")[0]) : now.getHours();
      const m = value ? parseInt(value.split(":")[1]) : now.getMinutes();
      setHour(h); setMinute(m); setMode("hour");
    }
  }, [visible]);

  const pad = (n: number) => String(n).padStart(2, "0");
  const fmt = () => `${pad(hour)}:${pad(minute)}`;

  const measureClock = () => {
    clockRef.current?.measure((_fx, _fy, _w, _h, px, py) => {
      setClockPos({ x: px + CLOCK_R, y: py + CLOCK_R });
    });
  };

  const angleFromTouch = (tx: number, ty: number) => {
    const dx = tx - clockPos.x;
    const dy = ty - clockPos.y;
    let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360;
    return angle;
  };

  const distFromCenter = (tx: number, ty: number) => {
    const dx = tx - clockPos.x;
    const dy = ty - clockPos.y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleClockTouch = (tx: number, ty: number) => {
    const angle = angleFromTouch(tx, ty);
    if (mode === "hour") {
      const dist  = distFromCenter(tx, ty);
      const inner = dist < (CLOCK_R * 0.6); 
      let h = Math.round(angle / 30) % 12;
      if (inner) h = h === 0 ? 0 : h + 12;
      else       h = h === 0 ? 12 : h;
      setHour(h);
    } else {
      let m = Math.round(angle / 6) % 60;
      if (m < 0) m += 60;
      setMinute(m);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: (evt) => {
        const { pageX, pageY } = evt.nativeEvent;
        handleClockTouch(pageX, pageY);
      },
      onPanResponderMove: (evt) => {
        const { pageX, pageY } = evt.nativeEvent;
        handleClockTouch(pageX, pageY);
      },
      onPanResponderRelease: () => {
        if (mode === "hour") {
          setTimeout(() => setMode("minute"), 150);
        }
      },
    })
  ).current;

  const hourAngle   = mode === "hour"
    ? (hour % 12) * 30
    : (hour % 12) * 30;
  const minuteAngle = minute * 6;
  const handAngle   = mode === "hour" ? hourAngle : minuteAngle;

  const handR    = mode === "hour"
    ? (hour >= 1 && hour <= 12 ? HOUR_R : INNER_R)
    : MIN_R;
  const handX    = CLOCK_R + handR * Math.sin((handAngle * Math.PI) / 180);
  const handY    = CLOCK_R - handR * Math.cos((handAngle * Math.PI) / 180);

  const renderHourNumbers = () => {
    const nums = [];
    for (let h = 1; h <= 12; h++) {
      const angle = (h * 30 * Math.PI) / 180;
      const x = CLOCK_R + HOUR_R * Math.sin(angle) - 16;
      const y = CLOCK_R - HOUR_R * Math.cos(angle) - 16;
      const selected = hour === h;
      nums.push(
        <TouchableOpacity key={`o${h}`}
          style={[tm.numBtn, { left: x, top: y }, selected && tm.numBtnSel]}
          onPress={() => { setHour(h); setTimeout(() => setMode("minute"), 150); }}>
          <Text style={[tm.numT, selected && tm.numTSel]}>{h}</Text>
        </TouchableOpacity>
      );
    }
    const innerNums = [13,14,15,16,17,18,19,20,21,22,23,0];
    innerNums.forEach((h, i) => {
      const angle = ((i + 1) * 30 * Math.PI) / 180;
      const x = CLOCK_R + INNER_R * Math.sin(angle) - 12;
      const y = CLOCK_R - INNER_R * Math.cos(angle) - 12;
      const selected = hour === h;
      nums.push(
        <TouchableOpacity key={`i${h}`}
          style={[tm.numBtnSm, { left: x, top: y }, selected && tm.numBtnSel]}
          onPress={() => { setHour(h); setTimeout(() => setMode("minute"), 150); }}>
          <Text style={[tm.numTSm, selected && tm.numTSel]}>{pad(h)}</Text>
        </TouchableOpacity>
      );
    });
    return nums;
  };

  const renderMinuteNumbers = () => {
    const nums = [];
    for (let m = 0; m < 60; m += 5) {
      const angle = (m * 6 * Math.PI) / 180;
      const x = CLOCK_R + MIN_R * Math.sin(angle) - 16;
      const y = CLOCK_R - MIN_R * Math.cos(angle) - 16;
      const selected = minute === m;
      nums.push(
        <TouchableOpacity key={m}
          style={[tm.numBtn, { left: x, top: y }, selected && tm.numBtnSel]}
          onPress={() => setMinute(m)}>
          <Text style={[tm.numT, selected && tm.numTSel]}>{pad(m)}</Text>
        </TouchableOpacity>
      );
    }
    return nums;
  };

  const QUICK = ["Tidak Ada Waktu","07:00","09:00","10:00","12:00","14:00","16:00","18:00"];

  const applyTyped = () => {
    const h = parseInt(typedH); const m = parseInt(typedM);
    if (!isNaN(h) && h >= 0 && h <= 23) setHour(h);
    if (!isNaN(m) && m >= 0 && m <= 59) setMinute(m);
  };

  const switchToKeyboard = () => {
    setTypedH(pad(hour)); setTypedM(pad(minute));
    setFocusField("hour"); setInputMode("keyboard");
    setTimeout(() => hourInputRef.current?.focus(), 100);
  };

  const switchToClock = () => {
    applyTyped(); setInputMode("clock"); setMode("hour");
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={tm.overlay}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
              <View style={tm.box}>
                <Text style={tm.title}>Atur waktu</Text>

                <View style={tm.digital}>
                  {inputMode === "clock" ? (
                    <>
                      <TouchableOpacity
                        style={[tm.digitalBox, mode === "hour" && tm.digitalBoxActive]}
                        onPress={() => setMode("hour")}>
                        <Text style={[tm.digitalH, mode === "hour" && tm.digitalActive]}>{pad(hour)}</Text>
                      </TouchableOpacity>
                      <Text style={tm.digitalDot}>:</Text>
                      <TouchableOpacity
                        style={[tm.digitalBox, mode === "minute" && tm.digitalBoxActive]}
                        onPress={() => setMode("minute")}>
                        <Text style={[tm.digitalM, mode === "minute" && tm.digitalActive]}>{pad(minute)}</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={[tm.digitalBox, focusField === "hour" && tm.digitalBoxActive]}
                        onPress={() => { setFocusField("hour"); hourInputRef.current?.focus(); }}>
                        <TextInput
                          ref={hourInputRef}
                          style={[tm.digitalH, tm.digitalActive, { textAlign: "center", minWidth: 70 }]}
                          value={typedH}
                          onChangeText={v => {
                            const c = v.replace(/[^0-9]/g,"").slice(0,2);
                            setTypedH(c);
                            if (c.length === 2) { setFocusField("minute"); minuteInputRef.current?.focus(); }
                          }}
                          keyboardType="number-pad"
                          maxLength={2}
                          selectTextOnFocus
                          onFocus={() => setFocusField("hour")}
                        />
                      </TouchableOpacity>
                      <Text style={tm.digitalDot}>:</Text>
                      <TouchableOpacity
                        style={[tm.digitalBox, focusField === "minute" && tm.digitalBoxActive]}
                        onPress={() => { setFocusField("minute"); minuteInputRef.current?.focus(); }}>
                        <TextInput
                          ref={minuteInputRef}
                          style={[tm.digitalM, tm.digitalActive, { textAlign: "center", minWidth: 70 }]}
                          value={typedM}
                          onChangeText={v => setTypedM(v.replace(/[^0-9]/g,"").slice(0,2))}
                          keyboardType="number-pad"
                          maxLength={2}
                          selectTextOnFocus
                          onFocus={() => setFocusField("minute")}
                        />
                      </TouchableOpacity>
                    </>
                  )}
                </View>

                {inputMode === "clock" && (
                  <View ref={clockRef} onLayout={measureClock} style={tm.clock} {...panResponder.panHandlers}>
                    <View style={tm.clockFace} />
                    <View style={tm.centerDot} />
                    <View style={{
                      width: 2, height: handR, position: "absolute",
                      left: CLOCK_R - 1, top: CLOCK_R - handR,
                      backgroundColor: "#6d9dfc", borderRadius: 2,
                      transformOrigin: `1px ${handR}px`,
                      transform: [{ rotate: `${handAngle}deg` }],
                    }} />
                    <View style={[tm.handDot, { left: handX - 16, top: handY - 16 }]} />
                    {mode === "hour" ? renderHourNumbers() : renderMinuteNumbers()}
                  </View>
                )}

                <TouchableOpacity
                  style={{ marginTop: inputMode === "keyboard" ? 8 : 8, marginBottom: 4, alignSelf: "flex-start" }}
                  onPress={inputMode === "clock" ? switchToKeyboard : switchToClock}>
                  <Feather name={inputMode === "clock" ? "grid" : "clock"} size={24} color="#888" />
                </TouchableOpacity>

                <View style={tm.quickGrid}>
                  {QUICK.map(q => {
                    const isSel = q !== "Tidak Ada Waktu" && q === fmt();
                    return (
                      <TouchableOpacity key={q}
                        style={[tm.quickChip, isSel && tm.quickChipSel]}
                        onPress={() => {
                          if (q === "Tidak Ada Waktu") { onConfirm("Tidak"); return; }
                          const [h, m] = q.split(":").map(Number);
                          setHour(h); setMinute(m);
                          if (inputMode === "keyboard") {
                            setTypedH(String(h).padStart(2,"0"));
                            setTypedM(String(m).padStart(2,"0"));
                          }
                        }}>
                        <Text style={[tm.quickT, isSel && tm.quickTSel]}>{q}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={tm.footer}>
                  <TouchableOpacity onPress={onCancel}>
                    <Text style={tm.btnC}>BATAL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => {
                    if (inputMode === "keyboard") applyTyped();
                    setTimeout(() => onConfirm(fmt()), 0);
                  }}>
                    <Text style={tm.btnD}>SELESAI</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

function CalendarModal({ visible, selectedDate, onConfirm, onCancel }: {
  visible: boolean; selectedDate: string;
  onConfirm: (d: string) => void; onCancel: () => void;
}) {
  const today = new Date();
  const [viewY, setViewY] = useState(today.getFullYear());
  const [viewM, setViewM] = useState(today.getMonth());
  const [picked, setPicked] = useState(selectedDate || "");

  useEffect(() => {
    if (visible) {
      if (selectedDate && selectedDate !== "Tidak ada") {
        const p = selectedDate.split("/");
        if (p.length === 3) { setViewY(+p[0]); setViewM(+p[1] - 1); }
      } else { setViewY(today.getFullYear()); setViewM(today.getMonth()); }
      setPicked(selectedDate || "");
    }
  }, [visible]);

  const MONTHS = ["JANUARI","FEBRUARI","MARET","APRIL","MEI","JUNI","JULI","AGUSTUS","SEPTEMBER","OKTOBER","NOVEMBER","DESEMBER"];
  const pad = (n: number) => String(n).padStart(2, "0");
  const fmt = (y: number, m: number, d: number) => `${y}/${pad(m + 1)}/${pad(d)}`;

  const fd  = new Date(viewY, viewM, 1).getDay();
  const dim = new Date(viewY, viewM + 1, 0).getDate();
  const dpm = new Date(viewY, viewM, 0).getDate();
  const cells: { day: number; cur: boolean }[] = [];
  for (let i = fd - 1; i >= 0; i--) cells.push({ day: dpm - i, cur: false });
  for (let d = 1; d <= dim; d++) cells.push({ day: d, cur: true });
  let nx = 1; while (cells.length % 7 !== 0) cells.push({ day: nx++, cur: false });

  const prev = () => { if (viewM === 0) { setViewM(11); setViewY(y => y - 1); } else setViewM(m => m - 1); };
  const next = () => { if (viewM === 11) { setViewM(0); setViewY(y => y + 1); } else setViewM(m => m + 1); };
  const quick = (offset: number | null) => {
    if (offset === null) { setPicked(""); return; }
    const d = new Date(today); d.setDate(d.getDate() + offset);
    setViewY(d.getFullYear()); setViewM(d.getMonth());
    setPicked(fmt(d.getFullYear(), d.getMonth(), d.getDate()));
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={cal.overlay}>
          <TouchableWithoutFeedback>
            <View style={cal.box}>
              <View style={cal.nav}>
                <TouchableOpacity onPress={prev}><Feather name="chevron-left" size={20} color="#333" /></TouchableOpacity>
                <Text style={cal.navTitle}>{MONTHS[viewM]} {viewY}</Text>
                <TouchableOpacity onPress={next}><Feather name="chevron-right" size={20} color="#333" /></TouchableOpacity>
              </View>
              <View style={cal.row}>
                {["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map(d => <Text key={d} style={cal.dh}>{d}</Text>)}
              </View>
              {Array.from({ length: cells.length / 7 }).map((_, ri) => (
                <View key={ri} style={cal.row}>
                  {cells.slice(ri * 7, ri * 7 + 7).map((c, ci) => {
                    const sel = c.cur && fmt(viewY, viewM, c.day) === picked;
                    return (
                      <TouchableOpacity key={ci} style={[cal.cell, sel && cal.cellSel]}
                        onPress={() => c.cur && setPicked(fmt(viewY, viewM, c.day))}>
                        <Text style={[cal.ct, !c.cur && cal.ctOther, sel && cal.ctSel]}>{c.day}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
              <View style={cal.qr}>
                <TouchableOpacity style={cal.chip} onPress={() => quick(null)}><Text style={cal.chipT}>Tidak ada tanggal</Text></TouchableOpacity>
                <TouchableOpacity style={cal.chip} onPress={() => quick(0)}><Text style={cal.chipT}>Hari ini</Text></TouchableOpacity>
              </View>
              <View style={cal.qr}>
                <TouchableOpacity style={cal.chip} onPress={() => quick(1)}><Text style={cal.chipT}>Besok</Text></TouchableOpacity>
                <TouchableOpacity style={cal.chip} onPress={() => quick(3)}><Text style={cal.chipT}>3 Hari Kemudian</Text></TouchableOpacity>
              </View>
              <View style={cal.footer}>
                <TouchableOpacity onPress={onCancel}><Text style={cal.btnC}>BATAL</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => onConfirm(picked)}><Text style={cal.btnD}>SELESAI</Text></TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

function RepeatModal({ visible, repeat, onConfirm, onCancel }: {
  visible: boolean; repeat: string; onConfirm: (r: string) => void; onCancel: () => void;
}) {
  const [on, setOn] = useState(repeat !== "Tidak");
  const [sel, setSel] = useState(repeat !== "Tidak" ? repeat : "Harian");
  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={rep.overlay}>
          <TouchableWithoutFeedback>
            <View style={rep.box}>
              <View style={rep.header}>
                <Text style={rep.title}>Ulangi Tugas</Text>
                <TouchableOpacity style={[rep.toggle, on && rep.toggleOn]} onPress={() => setOn(!on)}>
                  <View style={[rep.thumb, on && rep.thumbOn]} />
                </TouchableOpacity>
              </View>
              <View style={rep.opts}>
                {["Jam","Harian","Mingguan","Bulanan"].map(o => (
                  <TouchableOpacity key={o} style={[rep.chip, sel === o && on && rep.chipSel]}
                    onPress={() => { setSel(o); setOn(true); }}>
                    <Text style={[rep.chipT, sel === o && on && rep.chipTSel]}>{o}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={rep.footer}>
                <TouchableOpacity onPress={onCancel}><Text style={rep.btnC}>BATAL</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => onConfirm(on ? sel : "Tidak")}><Text style={rep.btnD}>SELESAI</Text></TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

function NotesModal({ visible, notes, onConfirm, onCancel }: {
  visible: boolean; notes: string; onConfirm: (n: string) => void; onCancel: () => void;
}) {
  const [text, setText] = useState(notes);
  useEffect(() => { setText(notes); }, [notes, visible]);
  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <TouchableWithoutFeedback onPress={onCancel}>
          <View style={not.overlay}>
            <TouchableWithoutFeedback>
              <View style={not.box}>
                <Text style={not.title}>Catatan</Text>
                <TextInput style={not.input} value={text} onChangeText={setText} multiline
                  placeholder="Tulis catatan..." placeholderTextColor="#aaa" autoFocus />
                <View style={not.footer}>
                  <TouchableOpacity onPress={onCancel}><Text style={not.btnC}>BATAL</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => onConfirm(text)}><Text style={not.btnD}>SIMPAN</Text></TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function AttachModal({ visible, onPick, onCancel }: {
  visible: boolean; onPick: (t: string) => void; onCancel: () => void;
}) {
  const OPTS   = [{icon:"image",label:"Foto",t:"image"},{icon:"film",label:"Video",t:"video"},
    {icon:"music",label:"Audio",t:"audio"},{icon:"mic",label:"Rekaman",t:"record"},{icon:"file",label:"File",t:"file"}];
  const COLORS = ["#4e8ef7","#7c5ef7","#4caf50","#f44336","#ff9800"];
  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={att.overlay}>
          <TouchableWithoutFeedback>
            <View style={att.sheet}>
              <View style={att.row}>
                {OPTS.map((o, i) => (
                  <TouchableOpacity key={o.t} style={att.opt} onPress={() => onPick(o.t)}>
                    <View style={[att.icon, { backgroundColor: COLORS[i] }]}>
                      <Feather name={o.icon as any} size={26} color="#fff" />
                    </View>
                    <Text style={att.label}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export default function TaskDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const taskId = id as string;

  const [title, setTitle]           = useState("");
  const [category, setCategory]     = useState("Tidak Ada Kategori");
  const [subtasks, setSubtasks]     = useState<Subtask[]>([]);
  const [deadline, setDeadline]     = useState("");
  const [timeReminder, setTimeReminder] = useState("Tidak");
  const [repeat, setRepeat]         = useState("Tidak");
  const [notes, setNotes]           = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  const [categories, setCategories] = useState<string[]>(["Tidak Ada Kategori","Kerja","Pribadi","Wishlist","Hari Ulang Tahun"]);
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const [showAddCatInput, setShowAddCatInput] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const [showCal,     setShowCal]     = useState(false);
  const [showTime,    setShowTime]    = useState(false);   
  const [showRep,     setShowRep]     = useState(false);
  const [showNot,     setShowNot]     = useState(false);
  const [showAtt,     setShowAtt]     = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  const [isSaving,   setIsSaving]   = useState(false);
  const [savedBadge, setSavedBadge] = useState(false);

  const [navSidebarOpen, setNavSidebarOpen]   = useState(false);
  const [showNavCatSec, setShowNavCatSec]     = useState(true);
  const [showNavCatInput, setShowNavCatInput] = useState(false);
  const [navNewCat, setNavNewCat]             = useState("");
  const navSlide = useRef(new Animated.Value(-width)).current;

  useEffect(() => {
    (async () => {
      try {
        const [rt, rc] = await Promise.all([
          AsyncStorage.getItem(TASKS_KEY),
          AsyncStorage.getItem(CATEGORIES_KEY),
        ]);
        if (rc) {
          const parsed: string[] = JSON.parse(rc);
          setCategories(prev => [...new Set(["Tidak Ada Kategori", ...parsed, ...prev])]);
        }
        if (rt) {
          const tasks: any[] = JSON.parse(rt);
          const t = tasks.find(x => String(x.id) === String(taskId));
          if (t) {
            setTitle(t.title || "");
            setCategory(t.category || "Tidak Ada Kategori");
            setSubtasks(Array.isArray(t.subtasks) ? t.subtasks
              : t.subtask ? [{ id: "m0", text: t.subtask, completed: false }]
              : []);
            setDeadline(t.deadline || "");
            setTimeReminder(t.timeReminder || "Tidak");
            setRepeat(t.repeat || "Tidak");
            setNotes(t.notes || "");
            setAttachments(t.attachments || []);
          }
        }
      } catch (e) { console.warn(e); }
    })();
  }, [taskId]);

  const saveTask = async (overrides?: Partial<{
    title: string; category: string; subtasks: Subtask[]; deadline: string;
    timeReminder: string; repeat: string; notes: string; attachments: Attachment[];
  }>) => {
    setIsSaving(true);
    try {
      const raw = await AsyncStorage.getItem(TASKS_KEY);
      const tasks: any[] = raw ? JSON.parse(raw) : [];
      const idx = tasks.findIndex(t => String(t.id) === String(taskId));
      const updated = {
        ...(idx !== -1 ? tasks[idx] : { id: taskId }),
        title:        overrides?.title        ?? title,
        category:     overrides?.category     ?? category,
        subtasks:     overrides?.subtasks     ?? subtasks,
        deadline:     overrides?.deadline     ?? deadline,
        timeReminder: overrides?.timeReminder ?? timeReminder,
        repeat:       overrides?.repeat       ?? repeat,
        notes:        overrides?.notes        ?? notes,
        attachments:  overrides?.attachments  ?? attachments,
        updatedAt:    Date.now(),
      };
      if (idx !== -1) tasks[idx] = updated; else tasks.unshift(updated);
      await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
      setSavedBadge(true);
      setTimeout(() => setSavedBadge(false), 2000);
    } catch (e) { console.warn(e); }
    setIsSaving(false);
  };

  const deleteTask = async () => {
    try {
      const raw = await AsyncStorage.getItem(TASKS_KEY);
      if (raw) {
        const tasks: any[] = JSON.parse(raw);
        await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks.filter(t => String(t.id) !== String(taskId))));
      }
      setShowSidebar(false); router.back();
    } catch (e) { console.warn(e); }
  };

  const addSubtask    = () => setSubtasks(p => [...p, { id: Date.now().toString(), text: "", completed: false }]);
  const updateSubtask = (id: string, text: string) => setSubtasks(p => p.map(x => x.id === id ? { ...x, text } : x));
  const toggleSubtask = (id: string) => setSubtasks(p => p.map(x => x.id === id ? { ...x, completed: !x.completed } : x));
  const removeSubtask = (id: string) => setSubtasks(p => p.filter(x => x.id !== id));

  const persistCategories = async (cats: string[]) => {
    try { await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats)); } catch (e) {}
  };
  const addCategory = (name: string) => {
    const n = name.trim(); if (!n) return;
    setCategories(p => { if (p.includes(n)) return p; const nx = [...p, n]; persistCategories(nx); return nx; });
  };

  const openNavSidebar = () => {
    setNavSidebarOpen(true);
    Animated.timing(navSlide, { toValue: 0, duration: 300, useNativeDriver: false }).start();
  };
  const closeNavSidebar = () => {
    Animated.timing(navSlide, { toValue: -width, duration: 300, useNativeDriver: false })
      .start(() => setNavSidebarOpen(false));
  };

  const handleAttach = async (type: string) => {
    setShowAtt(false);
    try {
      if (type === "image" || type === "video") {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) { Alert.alert("Izin ditolak", "Butuh izin galeri."); return; }
        const r = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: type === "image" ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
        });
        if (!r.canceled && r.assets?.length) {
          const a = r.assets[0];
          setAttachments(p => [...p, { id: Date.now().toString(), name: a.fileName || `file.${type === "image" ? "jpg" : "mp4"}`, uri: a.uri, type }]);
        }
      } else if (type === "file" || type === "audio") {
        const r = await DocumentPicker.getDocumentAsync({ type: type === "audio" ? "audio/*" : "*/*", copyToCacheDirectory: true });
        if (r.assets?.length) {
          const a = r.assets[0];
          setAttachments(p => [...p, { id: Date.now().toString(), name: a.name, uri: a.uri, type }]);
        }
      } else { Alert.alert("Info", "Fitur rekaman belum tersedia."); }
    } catch (e) { console.warn(e); }
  };

  const Row = ({ icon, label, value, onPress, accent }: { icon: any; label: string; value: string; onPress: () => void; accent?: boolean }) => (
    <>
      <TouchableOpacity style={d.row} onPress={onPress}>
        <View style={d.rowL}><Feather name={icon} size={20} color="#777" /><Text style={d.rowT}>{label}</Text></View>
        <View style={[d.badge, accent && d.badgeA]}>
          <Text style={[d.badgeT, accent && d.badgeTA]}>{value}</Text>
        </View>
      </TouchableOpacity>
      <View style={d.divider} />
    </>
  );

  const timeDisplay = timeReminder === "Tidak" ? "Tidak ada" : timeReminder;

  return (
    <SafeAreaView style={d.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ paddingBottom: 100 }}>

          <View style={d.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Feather name="arrow-left" size={24} color="#222" />
            </TouchableOpacity>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <TouchableOpacity onPress={() => saveTask()} style={[d.saveBtn, savedBadge && d.saveBtnOk]} disabled={isSaving}>
                <Feather name={savedBadge ? "check" : "save"} size={16} color="#fff" />
                <Text style={d.saveBtnT}>{savedBadge ? "Tersimpan" : isSaving ? "Menyimpan..." : "Simpan"}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSidebar(true)} style={{ padding: 8 }}>
                <Feather name="more-vertical" size={22} color="#222" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={d.catChip} onPress={() => setShowCatDropdown(!showCatDropdown)}>
            <Text style={d.catChipT}>{category}</Text>
            <Feather name={showCatDropdown ? "chevron-up" : "chevron-down"} size={16} color="#666" />
          </TouchableOpacity>

          {showCatDropdown && (
            <View style={d.catDropdown}>
              <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                {categories.map((item, i) => (
                  <TouchableOpacity key={i}
                    style={[d.catItem, category === item && { backgroundColor: "#edf3ff" }]}
                    onPress={() => { setCategory(item); setShowCatDropdown(false); setShowAddCatInput(false); }}>
                    <Text style={[d.catItemT, category === item && { color: "#4e8ef7", fontWeight: "600" }]}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {!showAddCatInput ? (
                <TouchableOpacity style={d.catItem} onPress={() => setShowAddCatInput(true)}>
                  <Feather name="plus" size={16} color="#6d9dfc" style={{ marginRight: 8 }} />
                  <Text style={{ color: "#6d9dfc", fontWeight: "600", fontSize: 15 }}>Buat baru</Text>
                </TouchableOpacity>
              ) : (
                <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#f0f0f0" }}>
                  <TextInput placeholder="Nama kategori baru" value={newCatName} onChangeText={setNewCatName} autoFocus style={d.catInput} />
                  <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 8, gap: 16 }}>
                    <TouchableOpacity onPress={() => { setShowAddCatInput(false); setNewCatName(""); }}>
                      <Text style={{ color: "#888", fontWeight: "600" }}>Batal</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => {
                      addCategory(newCatName);
                      setCategory(newCatName.trim() || category);
                      setShowAddCatInput(false); setNewCatName(""); setShowCatDropdown(false);
                    }}>
                      <Text style={{ color: "#6d9dfc", fontWeight: "700" }}>Simpan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          <TextInput value={title} onChangeText={setTitle} placeholder="Nama Tugas" style={d.titleInput} placeholderTextColor="#bbb" />

          {subtasks.map((sub, idx) => (
            <View key={sub.id} style={d.subItem}>
              <TouchableOpacity style={[d.subCircle, sub.completed && d.subCircleOk]} onPress={() => toggleSubtask(sub.id)}>
                {sub.completed && <Feather name="check" size={14} color="#fff" />}
              </TouchableOpacity>
              <TextInput
                placeholder={`Tugas sampingan ${idx + 1}`} placeholderTextColor="#bbb"
                style={[d.subInput, sub.completed && d.subInputDone]}
                value={sub.text} onChangeText={v => updateSubtask(sub.id, v)}
              />
              <TouchableOpacity onPress={() => removeSubtask(sub.id)}>
                <Feather name="x" size={20} color="#bbb" />
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity style={d.addSubBtn} onPress={addSubtask}>
            <Feather name="plus" size={20} color="#4e8ef7" />
            <Text style={d.addSubT}>Tambahkan tugas sampingan</Text>
          </TouchableOpacity>

          <View style={d.divider} />

          <Row icon="calendar"  label="Batas waktu"       value={deadline || "Tidak ada"}  onPress={() => setShowCal(true)} />

          <Row icon="clock"     label="Waktu & Pengingat" value={timeDisplay}               onPress={() => setShowTime(true)} />
          <Row icon="repeat"    label="Ulangi tugas"      value={repeat}                    onPress={() => setShowRep(true)} />
          <Row icon="file-text" label="Catatan"
            value={notes ? (notes.length > 20 ? notes.substring(0, 20) + "..." : notes) : "TAMBAH"}
            onPress={() => setShowNot(true)} accent={!notes} />

          <TouchableOpacity style={d.row} onPress={() => setShowAtt(true)}>
            <View style={d.rowL}><Feather name="paperclip" size={20} color="#777" /><Text style={d.rowT}>Lampiran</Text></View>
            <View style={[d.badge, attachments.length === 0 && d.badgeA]}>
              <Text style={[d.badgeT, attachments.length === 0 && d.badgeTA]}>{attachments.length > 0 ? `${attachments.length} file` : "TAMBAH"}</Text>
            </View>
          </TouchableOpacity>
          {attachments.length > 0 && (
            <View style={{ paddingTop: 4, paddingBottom: 8 }}>
              {attachments.map(a => (
                <View key={a.id} style={d.attItem}>
                  <Feather name={a.type === "image" ? "image" : a.type === "video" ? "film" : a.type === "audio" ? "music" : "file"} size={18} color="#4e8ef7" />
                  <Text style={d.attName} numberOfLines={1}>{a.name}</Text>
                  <TouchableOpacity onPress={() => setAttachments(p => p.filter(x => x.id !== a.id))}>
                    <Feather name="x" size={18} color="#bbb" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
          <View style={d.divider} />

        </ScrollView>
      </KeyboardAvoidingView>

      <View style={d.bottomNav}>
        <TouchableOpacity style={d.navItem} onPress={openNavSidebar}>
          <Feather name="menu" size={22} color="#aaa" />
        </TouchableOpacity>
        <TouchableOpacity style={d.navItem} onPress={() => router.back()}>
          <Feather name="file-text" size={22} color="#aaa" />
          <Text style={d.navText}>Tugas</Text>
        </TouchableOpacity>
        <TouchableOpacity style={d.navItem} onPress={() => router.push("/screens/calender")}>
          <Feather name="calendar" size={22} color="#aaa" />
          <Text style={d.navText}>Kalender</Text>
        </TouchableOpacity>
        <TouchableOpacity style={d.navItem} onPress={() => router.push("/screens/profil")}>
          <Feather name="user" size={22} color="#aaa" />
          <Text style={d.navText}>Milikku</Text>
        </TouchableOpacity>
      </View>

      {navSidebarOpen && (
        <>
          <TouchableOpacity style={d.overlay} activeOpacity={1} onPress={closeNavSidebar} />
          <Animated.View style={[d.sidebar, { left: navSlide }]}>
            <View style={d.sidebarHeader}><Text style={d.sidebarHeaderT}>My-List</Text></View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity style={d.menuItem} onPress={closeNavSidebar}>
                <Feather name="star" size={20} color="#f5c518" />
                <Text style={d.menuText}>Bintangi Tugas</Text>
              </TouchableOpacity>
              <TouchableOpacity style={d.sectionHdr} onPress={() => setShowNavCatSec(v => !v)}>
                <Text style={d.sectionT}>Kategori</Text>
                <Feather name={showNavCatSec ? "chevron-up" : "chevron-down"} size={18} color="#888" />
              </TouchableOpacity>
              {showNavCatSec && categories.map((item, i) => (
                <TouchableOpacity key={i} style={d.menuItem} onPress={() => { setCategory(item); closeNavSidebar(); }}>
                  <Feather name="tag" size={18} color="#888" />
                  <Text style={d.menuText}>{item}</Text>
                </TouchableOpacity>
              ))}
              {showNavCatSec && !showNavCatInput && (
                <TouchableOpacity style={d.menuItem} onPress={() => setShowNavCatInput(true)}>
                  <Feather name="plus" size={18} color="#6d9dfc" />
                  <Text style={[d.menuText, { color: "#6d9dfc" }]}>Buat baru</Text>
                </TouchableOpacity>
              )}
              {showNavCatSec && showNavCatInput && (
                <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
                  <TextInput placeholder="Nama kategori baru" value={navNewCat} onChangeText={setNavNewCat} style={d.sidebarInput} autoFocus />
                  <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 6 }}>
                    <TouchableOpacity onPress={() => { setShowNavCatInput(false); setNavNewCat(""); }} style={{ marginRight: 16 }}>
                      <Text style={{ color: "#888", fontWeight: "600" }}>Batal</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => { addCategory(navNewCat); setShowNavCatInput(false); setNavNewCat(""); }}>
                      <Text style={{ color: "#6d9dfc", fontWeight: "700" }}>Simpan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              <View style={d.sdivider} />
              {["Tema","Widget","Tanya-Jawab","Kritik & Saran","Ikuti Kami"].map((item, i) => (
                <TouchableOpacity key={i} style={d.menuItem}>
                  <Feather name="circle" size={18} color="#6d9dfc" />
                  <Text style={d.menuText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </>
      )}

      {showSidebar && (
        <View style={d.overlay}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowSidebar(false)} />
          <View style={d.dotSidebar}>
            <TouchableOpacity style={d.dotItem} onPress={deleteTask}>
              <Feather name="trash-2" size={18} color="red" style={{ marginRight: 10 }} />
              <Text style={{ fontSize: 16, color: "red", fontWeight: "600" }}>Hapus Tugas</Text>
            </TouchableOpacity>
            <TouchableOpacity style={d.dotItem} onPress={() => setShowSidebar(false)}>
              <Text style={{ fontSize: 16, color: "#333" }}>Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <TimeModal
        visible={showTime}
        value={timeReminder !== "Tidak" ? timeReminder : ""}
        onConfirm={v => { setTimeReminder(v); setShowTime(false); }}
        onCancel={() => setShowTime(false)}
      />
      <CalendarModal visible={showCal} selectedDate={deadline}
        onConfirm={v => { setDeadline(v); setShowCal(false); }} onCancel={() => setShowCal(false)} />
      <RepeatModal visible={showRep} repeat={repeat}
        onConfirm={v => { setRepeat(v); setShowRep(false); }} onCancel={() => setShowRep(false)} />
      <NotesModal visible={showNot} notes={notes}
        onConfirm={v => { setNotes(v); setShowNot(false); }} onCancel={() => setShowNot(false)} />
      <AttachModal visible={showAtt} onPick={handleAttach} onCancel={() => setShowAtt(false)} />
    </SafeAreaView>
  );
}

const tm = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", alignItems: "center" },
  box:       { backgroundColor: "#fff", borderRadius: 24, padding: 24, width: "92%", maxHeight: "95%" },
  title:     { fontSize: 20, fontWeight: "700", color: "#111", marginBottom: 12 },
  
  digital:   { flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  digitalH:  { fontSize: 56, fontWeight: "300", color: "#aaa", lineHeight: 64 },
  digitalM:  { fontSize: 56, fontWeight: "300", color: "#aaa", lineHeight: 64 },
  digitalDot:{ fontSize: 56, fontWeight: "300", color: "#aaa", lineHeight: 64, marginHorizontal: 2 },
  digitalActive: { color: "#111" },
  digitalBox:    { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 4 },
  digitalBoxActive: { backgroundColor: "#e8f0fe" },

  clock:     { width: CLOCK_R * 2, height: CLOCK_R * 2, alignSelf: "center", position: "relative" },
  clockFace: { position: "absolute", width: CLOCK_R * 2, height: CLOCK_R * 2, borderRadius: CLOCK_R, backgroundColor: "#f3f4f6" },
  centerDot: { position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: "#6d9dfc", left: CLOCK_R - 4, top: CLOCK_R - 4, zIndex: 10 },
  hand:      {},
  handDot:   { position: "absolute", width: 32, height: 32, borderRadius: 16, backgroundColor: "#6d9dfc", zIndex: 9 },

  numBtn:    { position: "absolute", width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  numBtnSm:  { position: "absolute", width: 24, height: 24, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  numBtnSel: { backgroundColor: "#6d9dfc" },
  numT:      { fontSize: 16, color: "#333" },
  numTSm:    { fontSize: 11, color: "#666" },
  numTSel:   { color: "#fff", fontWeight: "700" },

  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10, marginBottom: 8 },
  quickChip: { backgroundColor: "#f3f4f6", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  quickChipSel: { backgroundColor: "#6d9dfc" },
  quickT:    { fontSize: 14, color: "#333" },
  quickTSel: { color: "#fff", fontWeight: "600" },

  footer:    { flexDirection: "row", justifyContent: "flex-end", gap: 28, marginTop: 12 },
  btnC:      { fontSize: 15, color: "#999", fontWeight: "600" },
  btnD:      { fontSize: 15, color: "#111", fontWeight: "700" },
});

const d = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f6f7", paddingHorizontal: 18 },
  header:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 18 },
  saveBtn:   { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#6d9dfc", paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, elevation: 2 },
  saveBtnOk: { backgroundColor: "#34c759" },
  saveBtnT:  { color: "#fff", fontWeight: "700", fontSize: 14 },
  catChip:   { flexDirection: "row", alignItems: "center", backgroundColor: "#e9ecef", alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginBottom: 8 },
  catChipT:  { fontSize: 14, marginRight: 6, color: "#333" },
  catDropdown: { backgroundColor: "#fff", borderRadius: 14, marginBottom: 16, paddingVertical: 4, elevation: 4, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 8 },
  catItem:   { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#f5f5f5" },
  catItemT:  { fontSize: 15, color: "#333" },
  catInput:  { backgroundColor: "#f0f0f0", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  titleInput:{ fontSize: 26, fontWeight: "700", marginBottom: 20, color: "#222" },
  subItem:   { flexDirection: "row", alignItems: "center", marginBottom: 16, gap: 10 },
  subCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#bbb", justifyContent: "center", alignItems: "center" },
  subCircleOk: { backgroundColor: "#4e8ef7", borderColor: "#4e8ef7" },
  subInput:  { flex: 1, fontSize: 17, color: "#222" },
  subInputDone: { textDecorationLine: "line-through", color: "#999" },
  addSubBtn: { flexDirection: "row", alignItems: "center", marginBottom: 20, gap: 8 },
  addSubT:   { marginLeft: 2, fontSize: 16, color: "#333" },
  row:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 18 },
  rowL:      { flexDirection: "row", alignItems: "center" },
  rowT:      { marginLeft: 14, fontSize: 16, color: "#333" },
  badge:     { backgroundColor: "#e9edf3", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10 },
  badgeT:    { fontSize: 14, color: "#333" },
  badgeA:    { backgroundColor: "#eef3ff" },
  badgeTA:   { color: "#4e8ef7", fontWeight: "600" },
  divider:   { height: 1, backgroundColor: "#e5e7eb" },
  attItem:   { flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 4, gap: 10 },
  attName:   { flex: 1, fontSize: 14, color: "#333" },
  bottomNav: { position: "absolute", bottom: 0, left: 0, right: 0, height: 80, backgroundColor: "#fff", flexDirection: "row", justifyContent: "space-around", alignItems: "center", borderTopWidth: 1, borderColor: "#eee", paddingBottom: 10 },
  navItem:   { alignItems: "center" },
  navText:   { fontSize: 12, color: "#aaa", marginTop: 4 },
  overlay:   { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.4)", flexDirection: "row" },
  sidebar:   { position: "absolute", width: width * 0.85, height: "100%", backgroundColor: "#fff", borderTopRightRadius: 30, borderBottomRightRadius: 30, elevation: 25, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 15, shadowOffset: { width: 5, height: 0 } },
  sidebarHeader: { backgroundColor: "#6d9dfc", paddingTop: 60, paddingBottom: 30, paddingHorizontal: 20, borderTopRightRadius: 30 },
  sidebarHeaderT: { color: "#fff", fontSize: 22, fontWeight: "700", marginTop: 10 },
  menuItem:  { flexDirection: "row", alignItems: "center", paddingVertical: 15, paddingHorizontal: 20 },
  menuText:  { fontSize: 15, marginLeft: 18, flex: 1, color: "#333" },
  sectionHdr:{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14, marginTop: 10 },
  sectionT:  { fontSize: 14, color: "#888", fontWeight: "600" },
  sdivider:  { height: 1, backgroundColor: "#eee", marginVertical: 15, marginHorizontal: 20 },
  sidebarInput: { backgroundColor: "#f0f0f0", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  dotSidebar:{ width: 250, backgroundColor: "#fff", paddingTop: 60, paddingHorizontal: 20 },
  dotItem:   { flexDirection: "row", alignItems: "center", paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: "#eee" },
});

const cal = StyleSheet.create({
  overlay:  { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" },
  box:      { backgroundColor: "#fff", borderRadius: 20, padding: 20, width: "92%", maxHeight: "90%" },
  nav:      { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  navTitle: { fontSize: 16, fontWeight: "700", color: "#222" },
  row:      { flexDirection: "row", justifyContent: "space-around", marginBottom: 6 },
  dh:       { width: 36, textAlign: "center", fontSize: 13, color: "#999", fontWeight: "600" },
  cell:     { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center" },
  cellSel:  { backgroundColor: "#4e8ef7" },
  ct:       { fontSize: 15, color: "#222" },
  ctOther:  { color: "#ccc" },
  ctSel:    { color: "#fff", fontWeight: "700" },
  qr:       { flexDirection: "row", gap: 10, marginTop: 10 },
  chip:     { backgroundColor: "#f0f1f3", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  chipT:    { fontSize: 14, color: "#333" },
  footer:   { flexDirection: "row", justifyContent: "flex-end", gap: 24, marginTop: 16 },
  btnC:     { fontSize: 15, color: "#999", fontWeight: "600" },
  btnD:     { fontSize: 15, color: "#222", fontWeight: "700" },
});

const rep = StyleSheet.create({
  overlay:  { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" },
  box:      { backgroundColor: "#fff", borderRadius: 20, padding: 24, width: "88%" },
  header:   { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  title:    { flex: 1, fontSize: 18, fontWeight: "700", color: "#222" },
  toggle:   { width: 44, height: 26, borderRadius: 13, backgroundColor: "#ccc", justifyContent: "center", paddingHorizontal: 2 },
  toggleOn: { backgroundColor: "#4e8ef7" },
  thumb:    { width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" },
  thumbOn:  { alignSelf: "flex-end" },
  opts:     { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  chip:     { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, backgroundColor: "#f0f1f3" },
  chipSel:  { backgroundColor: "#4e8ef7" },
  chipT:    { fontSize: 15, color: "#333" },
  chipTSel: { color: "#fff", fontWeight: "600" },
  footer:   { flexDirection: "row", justifyContent: "flex-end", gap: 24 },
  btnC:     { fontSize: 15, color: "#999", fontWeight: "600" },
  btnD:     { fontSize: 15, color: "#222", fontWeight: "700" },
});

const not = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  box:     { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, minHeight: 280 },
  title:   { fontSize: 18, fontWeight: "700", color: "#222", marginBottom: 16 },
  input:   { borderWidth: 1, borderColor: "#e0e0e0", borderRadius: 12, padding: 14, fontSize: 16, minHeight: 140, textAlignVertical: "top", color: "#222" },
  footer:  { flexDirection: "row", justifyContent: "flex-end", gap: 24, marginTop: 16 },
  btnC:    { fontSize: 15, color: "#999", fontWeight: "600" },
  btnD:    { fontSize: 15, color: "#4e8ef7", fontWeight: "700" },
});

const att = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet:   { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 28, paddingBottom: 40 },
  row:     { flexDirection: "row", justifyContent: "space-around" },
  opt:     { alignItems: "center", gap: 8 },
  icon:    { width: 58, height: 58, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  label:   { fontSize: 13, color: "#444", marginTop: 4 },
});