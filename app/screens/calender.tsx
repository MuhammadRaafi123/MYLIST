import React, { useState, useRef, useCallback } from "react";
import {
  StyleSheet, Text, View, SafeAreaView, StatusBar,
  TouchableOpacity, ScrollView, Animated, Dimensions,
  Modal, TextInput, KeyboardAvoidingView, Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width } = Dimensions.get("window");
const TASKS_KEY      = "MY_LIST_TASKS";
const CATEGORIES_KEY = "MY_LIST_CATEGORIES";
type Subtask = { id: string; text: string; completed: boolean };
type Task = {
  id: string; title: string; category: string;
  date: { day: number | null; month: number; year: number } | null;
  completed: boolean; starred: boolean; subtasks: Subtask[];
  deadline?: string; timeReminder?: string; repeat?: string; notes?: string;
};

const saveTasks      = async (t: Task[]) => { try { await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(t)); } catch {} };
const saveCategories = async (c: string[]) => { try { await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(c)); } catch {} };

const MONTHS    = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const MONTHS_UP = MONTHS.map(m => m.toUpperCase());
const DAYS      = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const pad       = (n: number) => String(n).padStart(2, "0");

export default function CalendarScreen() {
  const today = new Date();

  const [tasks,      setTasks]      = useState<Task[]>([]);
  const [categories, setCategories] = useState<string[]>(["Kerja","Pribadi","Wishlist","Hari ulang tahun"]);
  const [viewYear,   setViewYear]   = useState(today.getFullYear());
  const [viewMonth,  setViewMonth]  = useState(today.getMonth());
  const [selDay,     setSelDay]     = useState<number | null>(today.getDate());
  const [expanded,   setExpanded]   = useState(true);

  const slideAnim = useRef(new Animated.Value(-width)).current;
  const [sidebarOpen,             setSidebarOpen]             = useState(false);
  const [showCatSec,              setShowCatSec]              = useState(true);
  const [showSidebarCatInput,     setShowSidebarCatInput]     = useState(false);
  const [sidebarNewCat,           setSidebarNewCat]           = useState("");

  const [addModal,        setAddModal]        = useState(false);
  const [taskTitle,       setTaskTitle]       = useState("");
  const [modalSubs,       setModalSubs]       = useState<Subtask[]>([]);
  const [selCat,          setSelCat]          = useState("Tidak Ada Kategori");
  const [addFinalDate,    setAddFinalDate]    = useState<Task["date"]>(null);
  const [showCatPicker,   setShowCatPicker]   = useState(false);
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCatName,      setNewCatName]      = useState("");
  const [addCalModal,     setAddCalModal]     = useState(false);
  const [addSelDay,       setAddSelDay]       = useState<number | null>(null);
  const [addViewMonth,    setAddViewMonth]    = useState(today.getMonth());
  const [addViewYear,     setAddViewYear]     = useState(today.getFullYear());

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      try {
        const [rt, rc] = await Promise.all([
          AsyncStorage.getItem(TASKS_KEY),
          AsyncStorage.getItem(CATEGORIES_KEY),
        ]);
        if (!active) return;
        if (rt) setTasks((JSON.parse(rt) as any[]).map(t => ({
          ...t,
          subtasks: Array.isArray(t.subtasks) ? t.subtasks
            : t.subtask ? [{ id: "m0", text: t.subtask, completed: false }] : [],
        })));
        if (rc) setCategories(JSON.parse(rc));
      } catch {}
    })();
    return () => { active = false; };
  }, []));

  const updateTasks = useCallback((fn: (p: Task[]) => Task[]) => {
    setTasks(p => { const n = fn(p); saveTasks(n); return n; });
  }, []);
  const updateCategories = useCallback((fn: (p: string[]) => string[]) => {
    setCategories(p => { const n = fn(p); saveCategories(n); return n; });
  }, []);

  const openSidebar = () => {
    setSidebarOpen(true);
    Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: false }).start();
  };
  const closeSidebar = () => {
    Animated.timing(slideAnim, { toValue: -width, duration: 300, useNativeDriver: false })
      .start(() => setSidebarOpen(false));
  };

  const changeMonth = (dir: "prev" | "next") => {
    if (dir === "prev") {
      if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
      else setViewMonth(m => m - 1);
    } else {
      if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
      else setViewMonth(m => m + 1);
    }
    setSelDay(null);
  };

  const firstDay    = new Date(viewYear, viewMonth, 1).getDay();
  const totalDays   = new Date(viewYear, viewMonth + 1, 0).getDate();
  const isThisMonth = today.getMonth() === viewMonth && today.getFullYear() === viewYear;

  const tasksOnDay = (day: number) => {
    const ddl = `${viewYear}/${pad(viewMonth + 1)}/${pad(day)}`;
    return tasks.filter(t =>
      (t.date?.day === day && t.date?.month === viewMonth && t.date?.year === viewYear)
      || t.deadline === ddl
    );
  };

  const selectedTasks = selDay ? tasksOnDay(selDay) : [];
  const noDateTasks   = tasks.filter(t => !t.date?.day && !t.deadline);

  const toggleComplete = (id: string) => updateTasks(p => p.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  const toggleStar     = (id: string) => updateTasks(p => p.map(t => t.id === id ? { ...t, starred:   !t.starred   } : t));

  const openAddModal = () => {
    setTaskTitle(""); setModalSubs([]); setSelCat("Tidak Ada Kategori");
    setAddFinalDate(selDay ? { day: selDay, month: viewMonth, year: viewYear } : null);
    setAddSelDay(selDay ?? null);
    setAddViewMonth(viewMonth); setAddViewYear(viewYear);
    setAddModal(true);
  };

  const submitTask = () => {
    if (!taskTitle.trim()) return;
    updateTasks(p => [{
      id: Date.now().toString(), title: taskTitle.trim(), category: selCat,
      date: addFinalDate, completed: false, starred: false,
      subtasks: modalSubs.filter(s => s.text.trim()),
    }, ...p]);
    setAddModal(false);
  };

  const addSub    = () => setModalSubs(p => [...p, { id: Date.now().toString(), text: "", completed: false }]);
  const updateSub = (id: string, text: string) => setModalSubs(p => p.map(s => s.id === id ? { ...s, text } : s));
  const removeSub = (id: string) => setModalSubs(p => p.filter(s => s.id !== id));

  const addCategoryFromSidebar = () => {
    const n = sidebarNewCat.trim();
    setShowSidebarCatInput(false); setSidebarNewCat("");
    if (n) updateCategories(p => p.includes(n) ? p : [...p, n]);
  };

  const saveCat = () => {
    const n = newCatName.trim();
    setShowNewCatInput(false); setNewCatName(""); setShowCatPicker(false);
    if (n) { updateCategories(p => p.includes(n) ? p : [...p, n]); setSelCat(n); }
  };

  const changeAddMonth = (dir: "prev" | "next") => {
    if (dir === "prev") {
      if (addViewMonth === 0) { setAddViewMonth(11); setAddViewYear(y => y - 1); }
      else setAddViewMonth(m => m - 1);
    } else {
      if (addViewMonth === 11) { setAddViewMonth(0); setAddViewYear(y => y + 1); }
      else setAddViewMonth(m => m + 1);
    }
    setAddSelDay(null);
  };

  const TaskCard = ({ task }: { task: Task }) => (
    <TouchableOpacity style={s.taskCard} activeOpacity={0.88}
      onPress={() => router.push({ pathname: "/screens/taskDetail", params: { id: task.id } })}>
      <TouchableOpacity style={[s.circle, task.completed && s.circleOk]} onPress={() => toggleComplete(task.id)}>
        {task.completed && <Feather name="check" size={12} color="#fff" />}
      </TouchableOpacity>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[s.taskTitle, task.completed && s.taskDone]}>{task.title}</Text>
        {task.subtasks?.slice(0, 2).map(sub => (
          <View key={sub.id} style={s.subRow}>
            <View style={[s.subDot, sub.completed && { backgroundColor: "#6d9dfc", borderColor: "#6d9dfc" }]} />
            <Text style={[s.subText, sub.completed && { textDecorationLine: "line-through" }]}>{sub.text}</Text>
          </View>
        ))}
        {(task.subtasks?.length ?? 0) > 2 && (
          <Text style={s.subMore}>+{task.subtasks.length - 2} tugas sampingan lainnya</Text>
        )}
        <View style={s.taskMeta}>
          <Text style={s.taskCat}>{task.category}</Text>
          {task.deadline && <Text style={s.taskDdl}>⏰ {task.deadline}</Text>}
        </View>
      </View>
      <TouchableOpacity onPress={() => toggleStar(task.id)} style={{ padding: 6 }}>
        <Feather name="star" size={18} color={task.starred ? "#f5c518" : "#ddd"} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderDay = (day: number, key?: number) => {
    const isToday  = isThisMonth && day === today.getDate();
    const isSel    = day === selDay;
    const dotCount = tasksOnDay(day).length;
    return (
      <TouchableOpacity key={key ?? day} style={s.dateCell}
        onPress={() => setSelDay(day === selDay ? null : day)}>
        <View style={[s.dateBubble, isToday && s.todayBubble, isSel && s.selBubble]}>
          <Text style={[s.dateText, isToday && s.todayText, isSel && s.selText]}>{day}</Text>
        </View>
        {dotCount > 0 && (
          <View style={s.dotRow}>
            {Array.from({ length: Math.min(dotCount, 3) }).map((_, i) => (
              <View key={i} style={[s.dot, isSel && { backgroundColor: "#6d9dfc" }]} />
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="dark-content" />

      <View style={s.header}>
        <View style={s.monthRow}>
          <TouchableOpacity onPress={() => changeMonth("prev")}>
            <Feather name="chevron-left" size={24} color="#555" />
          </TouchableOpacity>
          <Text style={s.monthText}>{MONTHS_UP[viewMonth]} {viewYear}</Text>
          <TouchableOpacity onPress={() => changeMonth("next")}>
            <Feather name="chevron-right" size={24} color="#555" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={s.expandBtn} onPress={() => setExpanded(v => !v)}>
          <Feather name={expanded ? "chevron-up" : "chevron-down"} size={22} color="#6d9dfc" />
        </TouchableOpacity>
      </View>

      <View style={s.calWrap}>
        <View style={s.daysRow}>
          {DAYS.map((d, i) => <Text key={i} style={s.dayLabel}>{d}</Text>)}
        </View>
        <View style={s.dateGrid}>
          {expanded ? (
            <>
              {Array.from({ length: firstDay }).map((_, i) => <View key={"e"+i} style={s.dateCell} />)}
              {Array.from({ length: totalDays }).map((_, i) => renderDay(i + 1))}
            </>
          ) : (
            Array.from({ length: 7 }).map((_, i) => {
              const ws  = Math.floor((today.getDate() - 1) / 7) * 7 + 1;
              const day = ws + i;
              return day > totalDays ? <View key={i} style={s.dateCell} /> : renderDay(day, i);
            })
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
      >
        {selDay !== null && (
          <View style={{ marginTop: 8 }}>
            <View style={s.secRow}>
              <Text style={s.secTitle}>{selDay} {MONTHS[viewMonth]} {viewYear}</Text>
              <TouchableOpacity style={s.addBtn} onPress={openAddModal}>
                <Feather name="plus" size={16} color="#6d9dfc" />
                <Text style={s.addBtnT}>Tambah</Text>
              </TouchableOpacity>
            </View>

            {selectedTasks.length === 0 ? (
              <View style={s.emptyDateWrap}>
                <Feather name="calendar" size={28} color="#c5d4f0" />
                <Text style={s.emptyDateT}>Tidak ada tugas di tanggal ini</Text>
              </View>
            ) : (
              selectedTasks.map(t => <TaskCard key={t.id} task={t} />)
            )}
          </View>
        )}

        {selDay === null && (() => {
          const mt = tasks.filter(t => {
            const byDate = t.date?.month === viewMonth && t.date?.year === viewYear && t.date?.day;
            const byDdl  = t.deadline?.startsWith(`${viewYear}/${pad(viewMonth + 1)}`);
            return byDate || byDdl;
          });
          return mt.length > 0
            ? <View style={{ marginTop: 8 }}>
                <Text style={s.secTitle}>Tugas Bulan {MONTHS[viewMonth]}</Text>
                {mt.map(t => <TaskCard key={t.id} task={t} />)}
              </View>
            : null;
        })()}

        {noDateTasks.length > 0 && (
          <View style={{ marginTop: 16 }}>
            <Text style={[s.secTitle, { color: "#aaa" }]}>Tanpa Tanggal</Text>
            {noDateTasks.map(t => <TaskCard key={t.id} task={t} />)}
          </View>
        )}

        {tasks.length === 0 && selDay === null && (
          <View style={s.emptyFull}>
            <View style={s.emptyIconWrap}>
              <Feather name="clipboard" size={70} color="#6d9dfc" />
            </View>
            <Text style={s.emptyTitle}>Belum Ada Tugas</Text>
            <Text style={s.emptySub}>Tekan tombol + untuk membuat tugas pertamamu</Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity style={s.fab} onPress={openAddModal}>
        <Feather name="plus" size={26} color="#fff" />
      </TouchableOpacity>

      <View style={s.bottomNav}>
        <TouchableOpacity style={s.navItem} onPress={openSidebar}>
          <Feather name="menu" size={22} color="#aaa" />
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem} onPress={() => router.push("/screens/home")}>
          <Feather name="file-text" size={22} color="#aaa" />
          <Text style={s.navText}>Tugas</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem}>
          <Feather name="calendar" size={22} color="#6d9dfc" />
          <Text style={s.navActive}>Kalender</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem} onPress={() => router.push("/screens/profil")}>
          <Feather name="user" size={22} color="#aaa" />
          <Text style={s.navText}>Milikku</Text>
        </TouchableOpacity>
      </View>

      {sidebarOpen && (
        <>
          <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={closeSidebar} />
          <Animated.View style={[s.sidebar, { left: slideAnim }]}>
            <View style={s.sidebarHdr}>
              <Text style={s.sidebarHdrT}>My-List</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity style={s.menuItem} onPress={closeSidebar}>
                <Feather name="star" size={20} color="#f5c518" />
                <Text style={s.menuT}>Bintangi Tugas</Text>
                <Text style={s.menuCount}>{tasks.filter(t => t.starred).length}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.secHdr} onPress={() => setShowCatSec(v => !v)}>
                <Text style={s.secHdrT}>Kategori</Text>
                <Feather name={showCatSec ? "chevron-up" : "chevron-down"} size={18} color="#888" />
              </TouchableOpacity>
              {showCatSec && categories.map((c, i) => (
                <TouchableOpacity key={i} style={s.menuItem}>
                  <Feather name="tag" size={18} color="#888" />
                  <Text style={s.menuT}>{c}</Text>
                  <Text style={s.menuCount}>{tasks.filter(t => t.category === c).length}</Text>
                </TouchableOpacity>
              ))}
              {showCatSec && !showSidebarCatInput && (
                <TouchableOpacity style={s.menuItem} onPress={() => setShowSidebarCatInput(true)}>
                  <Feather name="plus" size={18} color="#6d9dfc" />
                  <Text style={[s.menuT, { color: "#6d9dfc" }]}>Buat baru</Text>
                </TouchableOpacity>
              )}
              {showCatSec && showSidebarCatInput && (
                <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
                  <TextInput
                    placeholder="Nama kategori baru"
                    value={sidebarNewCat}
                    onChangeText={setSidebarNewCat}
                    style={s.sidebarInput}
                    autoFocus
                  />
                  <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 6 }}>
                    <TouchableOpacity onPress={() => { setShowSidebarCatInput(false); setSidebarNewCat(""); }} style={{ marginRight: 16 }}>
                      <Text style={{ color: "#888", fontWeight: "600" }}>Batal</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={addCategoryFromSidebar}>
                      <Text style={{ color: "#6d9dfc", fontWeight: "700" }}>Simpan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              <View style={s.divider} />
              {["Tema","Widget","Tanya-Jawab","Kritik & Saran","Ikuti Kami"].map((item, i) => (
                <TouchableOpacity key={i} style={s.menuItem}>
                  <Feather name="circle" size={18} color="#6d9dfc" />
                  <Text style={s.menuT}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </>
      )}

      <Modal visible={addModal} transparent animationType="fade" onRequestClose={() => setAddModal(false)}>
        <View style={s.modalOverlay}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setAddModal(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={s.modalBox}>
              <View style={s.modalHandle} />
              <TextInput
                placeholder="Masukkan tugas baru di sini" placeholderTextColor="#444"
                value={taskTitle} onChangeText={setTaskTitle}
                style={s.bigInput} multiline
              />
              {modalSubs.map((sub, idx) => (
                <View key={sub.id} style={s.subRow2}>
                  <View style={s.subCircle} />
                  <TextInput
                    placeholder={`Tugas sampingan ${idx + 1}`} placeholderTextColor="#aaa"
                    value={sub.text} onChangeText={t => updateSub(sub.id, t)}
                    style={s.subInput}
                  />
                  <TouchableOpacity onPress={() => removeSub(sub.id)}>
                    <Feather name="x" size={18} color="#888" />
                  </TouchableOpacity>
                </View>
              ))}
              {addFinalDate?.day && (
                <View style={s.dateBadge}>
                  <Feather name="calendar" size={14} color="#6d9dfc" />
                  <Text style={s.dateBadgeT}>{addFinalDate.day} {MONTHS[addFinalDate.month]} {addFinalDate.year}</Text>
                  <TouchableOpacity onPress={() => setAddFinalDate(null)}>
                    <Feather name="x" size={14} color="#aaa" />
                  </TouchableOpacity>
                </View>
              )}
              <View style={s.toolbar}>
                <TouchableOpacity style={s.catChip} onPress={() => setShowCatPicker(true)}>
                  <Text style={s.catChipT}>{selCat}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.toolIcon} onPress={() => setAddCalModal(true)}>
                  <Feather name="calendar" size={22} color="#9aa0a6" />
                </TouchableOpacity>
                <TouchableOpacity style={s.toolIcon} onPress={addSub}>
                  <Feather name="share-2" size={22} color="#9aa0a6" />
                </TouchableOpacity>
                <TouchableOpacity style={s.toolIcon}>
                  <Feather name="shopping-bag" size={22} color="#9aa0a6" />
                </TouchableOpacity>
                <TouchableOpacity style={s.sendBtn} onPress={submitTask}>
                  <Feather name="arrow-up" size={22} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal visible={showCatPicker} transparent animationType="fade">
        <TouchableOpacity style={s.pickerOverlay} activeOpacity={1}
          onPress={() => { setShowCatPicker(false); setShowNewCatInput(false); }}>
          <View style={s.pickerBox}>
            <ScrollView style={{ maxHeight: 300 }}>
              {categories.map((item, i) => (
                <TouchableOpacity key={i}
                  style={[s.pickerItem, selCat === item && s.pickerItemSel]}
                  onPress={() => { setSelCat(item); setShowCatPicker(false); setShowNewCatInput(false); }}>
                  <Text style={[s.pickerT, selCat === item && s.pickerTSel]}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {!showNewCatInput
              ? <TouchableOpacity style={[s.pickerItem, { borderTopWidth: 1, borderColor: "#eee" }]}
                  onPress={() => setShowNewCatInput(true)}>
                  <Text style={{ fontSize: 16, color: "#6d9dfc", fontWeight: "600" }}>+ Buat Baru</Text>
                </TouchableOpacity>
              : <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
                  <TextInput placeholder="Nama kategori baru" value={newCatName} onChangeText={setNewCatName}
                    style={s.sidebarInput} autoFocus />
                  <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 8, gap: 20 }}>
                    <TouchableOpacity onPress={() => { setShowNewCatInput(false); setNewCatName(""); }}>
                      <Text style={{ color: "#888", fontWeight: "600" }}>Batal</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={saveCat}>
                      <Text style={{ color: "#6d9dfc", fontWeight: "700" }}>Simpan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
            }
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={addCalModal} transparent animationType="fade">
        <TouchableOpacity style={s.calOverlay} activeOpacity={1} onPress={() => setAddCalModal(false)}>
          <View style={s.calBox} onStartShouldSetResponder={() => true}>
            <View style={s.calNav}>
              <TouchableOpacity onPress={() => changeAddMonth("prev")}>
                <Feather name="chevron-left" size={22} color="#555" />
              </TouchableOpacity>
              <Text style={s.calNavT}>{MONTHS_UP[addViewMonth]} {addViewYear}</Text>
              <TouchableOpacity onPress={() => changeAddMonth("next")}>
                <Feather name="chevron-right" size={22} color="#555" />
              </TouchableOpacity>
            </View>
            <View style={s.calDaysRow}>
              {DAYS.map((d, i) => <Text key={i} style={s.calDayT}>{d}</Text>)}
            </View>
            <View style={s.calGrid}>
              {(() => {
                const fd  = new Date(addViewYear, addViewMonth, 1).getDay();
                const dim = new Date(addViewYear, addViewMonth + 1, 0).getDate();
                const cells = [];
                for (let i = 0; i < fd; i++) cells.push(<View key={"e"+i} style={s.calCell} />);
                for (let d = 1; d <= dim; d++) {
                  const isSel = d === addSelDay;
                  cells.push(
                    <TouchableOpacity key={d} style={s.calCell} onPress={() => setAddSelDay(d)}>
                      <View style={[s.calCellIn, isSel && s.calCellSel]}>
                        <Text style={[s.calCellT, isSel && s.calCellTSel]}>{d}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                }
                return cells;
              })()}
            </View>
            <View style={s.calQuickRow}>
              {([
                { label: "Tidak ada tanggal", offset: null },
                { label: "Hari ini",          offset: 0    },
                { label: "Besok",             offset: 1    },
                { label: "3 Hari Kemudian",   offset: 3    },
              ] as { label: string; offset: number | null }[]).map(q => (
                <TouchableOpacity key={q.label} style={s.calQuickChip}
                  onPress={() => {
                    if (q.offset === null) { setAddSelDay(null); return; }
                    const d = new Date(today); d.setDate(today.getDate() + q.offset);
                    setAddSelDay(d.getDate()); setAddViewMonth(d.getMonth()); setAddViewYear(d.getFullYear());
                  }}>
                  <Text style={s.calQuickT}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={s.calFooter}>
              <TouchableOpacity onPress={() => { setAddSelDay(null); setAddCalModal(false); }}>
                <Text style={s.calBtnC}>BATAL</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                setAddFinalDate(addSelDay ? { day: addSelDay, month: addViewMonth, year: addViewYear } : null);
                setAddCalModal(false);
              }}>
                <Text style={s.calBtnD}>SELESAI</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: "#f4f6fb" },

  header:         { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  monthRow:       { flexDirection: "row", justifyContent: "center", alignItems: "center" },
  monthText:      { fontSize: 20, fontWeight: "700", marginHorizontal: 20, color: "#222", letterSpacing: 0.5 },
  expandBtn:      { alignItems: "center", marginTop: 6 },

  calWrap:        { paddingHorizontal: 16, paddingBottom: 8, backgroundColor: "#fff", borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 3, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 6 },
  daysRow:        { flexDirection: "row", justifyContent: "space-around", paddingVertical: 8 },
  dayLabel:       { width: width / 7 - 4, textAlign: "center", fontSize: 12, fontWeight: "600", color: "#999" },
  dateGrid:       { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around", paddingBottom: 10 },
  dateCell:       { width: width / 7 - 4, alignItems: "center", marginBottom: 4 },
  dateBubble:     { width: 34, height: 34, borderRadius: 17, justifyContent: "center", alignItems: "center" },
  todayBubble:    { borderWidth: 2, borderColor: "#6d9dfc" },
  selBubble:      { backgroundColor: "#6d9dfc" },
  dateText:       { fontSize: 15, color: "#333" },
  todayText:      { color: "#6d9dfc", fontWeight: "700" },
  selText:        { color: "#fff", fontWeight: "700" },
  dotRow:         { flexDirection: "row", gap: 2, marginTop: 2 },
  dot:            { width: 5, height: 5, borderRadius: 2.5, backgroundColor: "#c5d4f0" },

  listContent:    { paddingHorizontal: 20, paddingBottom: 120 },
  secRow:         { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10, marginTop: 4 },
  secTitle:       { fontSize: 16, fontWeight: "700", color: "#222" },
  addBtn:         { flexDirection: "row", alignItems: "center", gap: 4 },
  addBtnT:        { color: "#6d9dfc", fontWeight: "600", fontSize: 14 },

  taskCard:       { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12, elevation: 2, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, flexDirection: "row", alignItems: "flex-start" },
  circle:         { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: "#6d9dfc", justifyContent: "center", alignItems: "center", marginTop: 2 },
  circleOk:       { backgroundColor: "#6d9dfc" },
  taskTitle:      { fontSize: 15, fontWeight: "600", color: "#222" },
  taskDone:       { textDecorationLine: "line-through", opacity: 0.5 },
  subRow:         { flexDirection: "row", alignItems: "center", marginTop: 3 },
  subDot:         { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: "#bbb", marginRight: 8, marginTop: 2 },
  subText:        { color: "#888", fontSize: 13, flex: 1 },
  subMore:        { color: "#aaa", fontSize: 12, marginTop: 2 },
  taskMeta:       { flexDirection: "row", alignItems: "center", marginTop: 4, gap: 8 },
  taskCat:        { color: "#888", fontSize: 13 },
  taskDdl:        { color: "#6d9dfc", fontSize: 12 },

  emptyDateWrap:  { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 20, paddingHorizontal: 4 },
  emptyDateT:     { color: "#b0bdd6", fontSize: 14, fontWeight: "500" },

  emptyFull:      { alignItems: "center", paddingTop: 60 },
  emptyIconWrap:  { backgroundColor: "#e6edfb", padding: 28, borderRadius: 80, marginBottom: 20 },
  emptyTitle:     { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  emptySub:       { fontSize: 14, color: "#666", textAlign: "center", lineHeight: 20 },

  fab:            { position: "absolute", bottom: 100, right: 20, backgroundColor: "#6d9dfc", width: 60, height: 60, borderRadius: 30, justifyContent: "center", alignItems: "center", elevation: 8, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 6 },

  bottomNav:      { position: "absolute", bottom: 0, left: 0, right: 0, height: 80, backgroundColor: "#fff", flexDirection: "row", justifyContent: "space-around", alignItems: "center", borderTopWidth: 1, borderColor: "#eee", paddingBottom: 10 },
  navItem:        { alignItems: "center" },
  navText:        { fontSize: 12, color: "#aaa", marginTop: 4 },
  navActive:      { fontSize: 12, color: "#6d9dfc", marginTop: 4, fontWeight: "600" },

  overlay:        { position: "absolute", width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.4)" },
  sidebar:        { position: "absolute", width: width * 0.85, height: "100%", backgroundColor: "#fff", borderTopRightRadius: 30, borderBottomRightRadius: 30, elevation: 25 },
  sidebarHdr:     { backgroundColor: "#6d9dfc", paddingTop: 60, paddingBottom: 30, paddingHorizontal: 20, borderTopRightRadius: 30 },
  sidebarHdrT:    { color: "#fff", fontSize: 22, fontWeight: "700", marginTop: 10 },
  menuItem:       { flexDirection: "row", alignItems: "center", paddingVertical: 15, paddingHorizontal: 20 },
  menuT:          { fontSize: 15, marginLeft: 18, flex: 1, color: "#333" },
  menuCount:      { fontSize: 14, color: "#888" },
  secHdr:         { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14, marginTop: 10 },
  secHdrT:        { fontSize: 14, color: "#888", fontWeight: "600" },
  divider:        { height: 1, backgroundColor: "#eee", marginVertical: 15, marginHorizontal: 20 },
  sidebarInput:   { backgroundColor: "#f0f0f0", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },

  modalOverlay:   { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalBox:       { backgroundColor: "#e9e9e9", paddingHorizontal: 20, paddingTop: 15, paddingBottom: 25, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  modalHandle:    { width: 50, height: 5, backgroundColor: "#c4c4c4", borderRadius: 10, alignSelf: "center", marginBottom: 15 },
  bigInput:       { backgroundColor: "#dcdcdc", borderRadius: 20, padding: 20, fontSize: 18, minHeight: 80, maxHeight: 140, textAlignVertical: "top", marginBottom: 8 },
  subRow2:        { flexDirection: "row", alignItems: "center", backgroundColor: "#dcdcdc", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 8 },
  subCircle:      { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: "#6d9dfc", marginRight: 10 },
  subInput:       { flex: 1, fontSize: 14, color: "#333" },
  dateBadge:      { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#eef3ff", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, alignSelf: "flex-start", marginBottom: 8 },
  dateBadgeT:     { color: "#6d9dfc", fontSize: 13, fontWeight: "600" },
  toolbar:        { flexDirection: "row", alignItems: "center", marginTop: 4 },
  catChip:        { backgroundColor: "#d3d3d3", paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, marginRight: 12 },
  catChipT:       { fontSize: 14, color: "#111" },
  toolIcon:       { marginRight: 16 },
  sendBtn:        { marginLeft: "auto", backgroundColor: "#6d9dfc", width: 50, height: 50, borderRadius: 25, justifyContent: "center", alignItems: "center" },

  pickerOverlay:  { flex: 1, backgroundColor: "rgba(0,0,0,0.3)", justifyContent: "center", alignItems: "center" },
  pickerBox:      { width: "80%", backgroundColor: "#fff", borderRadius: 20, paddingVertical: 10 },
  pickerItem:     { paddingVertical: 15, paddingHorizontal: 20 },
  pickerItemSel:  { backgroundColor: "#edf3ff" },
  pickerT:        { fontSize: 16, color: "#333" },
  pickerTSel:     { color: "#6d9dfc", fontWeight: "600" },

  calOverlay:     { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" },
  calBox:         { backgroundColor: "#f5f5f5", borderRadius: 30, paddingTop: 20, paddingBottom: 25, paddingHorizontal: 18, width: "92%" },
  calNav:         { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 10, marginBottom: 14 },
  calNavT:        { fontSize: 16, fontWeight: "600", letterSpacing: 0.5 },
  calDaysRow:     { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  calDayT:        { width: 30, textAlign: "center", fontSize: 12, fontWeight: "600", color: "#888" },
  calGrid:        { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  calCell:        { width: "14.2%", aspectRatio: 1, justifyContent: "center", alignItems: "center" },
  calCellIn:      { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  calCellSel:     { backgroundColor: "#6d9dfc" },
  calCellT:       { fontSize: 15, color: "#333" },
  calCellTSel:    { color: "#fff", fontWeight: "700" },
  calQuickRow:    { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  calQuickChip:   { backgroundColor: "#e0e0e0", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10 },
  calQuickT:      { fontSize: 13, color: "#333" },
  calFooter:      { flexDirection: "row", justifyContent: "flex-end", gap: 24, marginTop: 16 },
  calBtnC:        { fontSize: 15, color: "#888", fontWeight: "600" },
  calBtnD:        { fontSize: 15, color: "#6d9dfc", fontWeight: "700" },
});