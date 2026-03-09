import React, { useRef, useCallback, useState } from "react";
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Animated, Dimensions, Pressable, Image,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width } = Dimensions.get("window");

const TASKS_KEY      = "MY_LIST_TASKS";
const CATEGORIES_KEY = "MY_LIST_CATEGORIES";

type Task = {
  id: string;
  title: string;
  category: string;
  completed: boolean;
  starred: boolean;
  date?: { day: number | null; month: number; year: number } | null;
  deadline?: string;
  subtasks?: { id: string; text: string; completed: boolean }[];
};

const DAY_LABELS = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const MONTH_NAMES = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

export default function ProfilScreen() {
  const slideAnim = useRef(new Animated.Value(-width)).current;
  const [open, setOpen] = useState(false);

  const [tasks,          setTasks]          = useState<Task[]>([]);
  const [categories,     setCategories]     = useState<string[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [pendingCount,   setPendingCount]   = useState(0);
  const [weeklyData,     setWeeklyData]     = useState<number[]>([0,0,0,0,0,0,0]);
  const [weekLabel,      setWeekLabel]      = useState("");
  const [upcoming7,      setUpcoming7]      = useState<Task[]>([]);
  const [catStats,       setCatStats]       = useState<{ name: string; total: number; done: number }[]>([]);
  const [weekOffset,     setWeekOffset]     = useState(0); 

  const loadData = useCallback(async () => {
    try {
      const [rt, rc] = await Promise.all([
        AsyncStorage.getItem(TASKS_KEY),
        AsyncStorage.getItem(CATEGORIES_KEY),
      ]);
      const allTasks: Task[] = rt ? JSON.parse(rt) : [];
      const allCats: string[] = rc ? JSON.parse(rc) : [];
      setTasks(allTasks);
      setCategories(allCats);
      computeStats(allTasks, allCats, weekOffset);
    } catch (e) { console.warn(e); }
  }, [weekOffset]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const computeStats = (allTasks: Task[], allCats: string[], offset: number) => {
    const today = new Date();

    setCompletedCount(allTasks.filter(t => t.completed).length);
    setPendingCount(allTasks.filter(t => !t.completed).length);

    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + offset * 7);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const fmt = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
    setWeekLabel(`${fmt(startOfWeek)}–${fmt(endOfWeek)}`);

    const weekly = [0, 0, 0, 0, 0, 0, 0];
    allTasks.forEach(t => {
      if (!t.completed || !t.date?.day) return;
      const td = new Date(t.date.year, t.date.month, t.date.day);
      const diff = Math.floor((td.getTime() - startOfWeek.getTime()) / (1000 * 60 * 60 * 24));
      if (diff >= 0 && diff < 7) weekly[diff] += 1;
    });
    setWeeklyData(weekly);

    const in7 = new Date(today); in7.setDate(today.getDate() + 7);
    const upcoming = allTasks.filter(t => {
      if (t.completed) return false;
      if (!t.date?.day) return false;
      const td = new Date(t.date.year, t.date.month, t.date.day);
      return td >= today && td <= in7;
    }).sort((a, b) => {
      const da = new Date(a.date!.year, a.date!.month, a.date!.day!);
      const db = new Date(b.date!.year, b.date!.month, b.date!.day!);
      return da.getTime() - db.getTime();
    });
    setUpcoming7(upcoming);

    const stats = allCats.map(cat => ({
      name: cat,
      total: allTasks.filter(t => t.category === cat).length,
      done:  allTasks.filter(t => t.category === cat && t.completed).length,
    })).filter(s => s.total > 0);
    setCatStats(stats);
  };

  const changeWeek = (dir: "prev" | "next") => {
    const next = weekOffset + (dir === "prev" ? -1 : 1);
    if (dir === "next" && next > 0) return; 
    setWeekOffset(next);
    computeStats(tasks, categories, next);
  };

  const openSidebar = () => {
    setOpen(true);
    Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start();
  };
  const closeSidebar = () => {
    Animated.timing(slideAnim, { toValue: -width, duration: 300, useNativeDriver: true })
      .start(() => setOpen(false));
  };

  const maxBar = Math.max(...weeklyData, 1);

  const today = new Date();
  const todayTasks = tasks.filter(t => {
    if (!t.date?.day) return false;
    return t.date.day === today.getDate() && t.date.month === today.getMonth() && t.date.year === today.getFullYear();
  });
  const todayDone  = todayTasks.filter(t => t.completed).length;
  const todayTotal = todayTasks.length;
  const todayPct   = todayTotal > 0 ? Math.round((todayDone / todayTotal) * 100) : 0;

  return (
    <SafeAreaView style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

        <View style={s.profileContainer}>
          <Image
            source={{ uri: "https://i.pravatar.cc/150?img=3" }}
            style={s.profileImage}
          />
          <View style={{ marginLeft: 15, flex: 1 }}>
            <Text style={s.profileName}>User</Text>
            <Text style={s.profileSub}>Selamat datang kembali 👋</Text>
          </View>
          {todayTotal > 0 && (
            <View style={s.todayBadge}>
              <Text style={s.todayBadgeNum}>{todayPct}%</Text>
              <Text style={s.todayBadgeSub}>hari ini</Text>
            </View>
          )}
        </View>

        <Text style={s.title}>Ringkasan Tugas</Text>

        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Feather name="check-circle" size={22} color="#34c759" style={{ marginBottom: 6 }} />
            <Text style={[s.statNumber, { color: "#34c759" }]}>{completedCount}</Text>
            <Text style={s.statLabel}>Tugas Selesai</Text>
          </View>
          <View style={s.statBox}>
            <Feather name="clock" size={22} color="#ff9500" style={{ marginBottom: 6 }} />
            <Text style={[s.statNumber, { color: "#ff9500" }]}>{pendingCount}</Text>
            <Text style={s.statLabel}>Tugas Tertunda</Text>
          </View>
        </View>

        {todayTotal > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Progress Hari Ini</Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12, gap: 12 }}>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, { width: `${todayPct}%` as any }]} />
              </View>
              <Text style={s.progressPct}>{todayDone}/{todayTotal}</Text>
            </View>
          </View>
        )}

        <View style={s.card}>
          <View style={s.rowBetween}>
            <Text style={s.cardTitle}>Penyelesaian tugas harian</Text>
            <View style={s.rowCenter}>
              <TouchableOpacity onPress={() => changeWeek("prev")}>
                <Feather name="chevron-left" size={18} color="#777" />
              </TouchableOpacity>
              <Text style={s.dateRange}>{weekLabel}</Text>
              <TouchableOpacity onPress={() => changeWeek("next")} disabled={weekOffset >= 0}>
                <Feather name="chevron-right" size={18} color={weekOffset >= 0 ? "#ddd" : "#777"} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.chartWrap}>
            <View style={s.yAxis}>
              {[maxBar, Math.ceil(maxBar/2), 0].map((v, i) => (
                <Text key={i} style={s.yLabel}>{v}</Text>
              ))}
            </View>
            <View style={s.barsArea}>
              <View style={s.horizontalLine} />
              {weeklyData.map((value, index) => {
                const isToday = weekOffset === 0 && index === today.getDay();
                const barH = value === 0 ? 4 : Math.max(4, (value / maxBar) * 100);
                return (
                  <View key={index} style={s.barCol}>
                    {value > 0 && (
                      <Text style={s.barLabel}>{value}</Text>
                    )}
                    <View style={[s.bar, { height: barH, backgroundColor: isToday ? "#6d9dfc" : "#a8c4ff" }]} />
                    <Text style={[s.weekText, isToday && { color: "#6d9dfc", fontWeight: "700" }]}>
                      {DAY_LABELS[index]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {weeklyData.every(v => v === 0) && (
            <Text style={s.noData}>Belum ada tugas selesai minggu ini</Text>
          )}
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Tugas dalam 7 hari ke depan</Text>
          {upcoming7.length === 0 ? (
            <Text style={s.emptyText}>Tidak ada tugas mendatang </Text>
          ) : (
            upcoming7.map(t => {
              const d = t.date!;
              const dateStr = `${d.day} ${MONTH_NAMES[d.month]}`;
              return (
                <TouchableOpacity key={t.id} style={s.upcomingItem}
                  onPress={() => router.push({ pathname: "/screens/taskDetail", params: { id: t.id } })}>
                  <View style={s.upcomingDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.upcomingTitle}>{t.title}</Text>
                    <Text style={s.upcomingCat}>{t.category}</Text>
                  </View>
                  <View style={s.upcomingDateBadge}>
                    <Text style={s.upcomingDateT}>{dateStr}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        <View style={s.card}>
          <View style={s.rowBetween}>
            <Text style={s.cardTitle}>Klasifikasi tugas yang belum selesai</Text>
          </View>
          {catStats.length === 0 ? (
            <Text style={s.emptyText}>Belum ada data kategori</Text>
          ) : (
            catStats.map((cat, i) => {
              const pct = cat.total > 0 ? Math.round((cat.done / cat.total) * 100) : 0;
              const pending = cat.total - cat.done;
              return (
                <View key={i} style={s.catItem}>
                  <View style={s.rowBetween}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Feather name="tag" size={14} color="#6d9dfc" />
                      <Text style={s.catName}>{cat.name}</Text>
                    </View>
                    <Text style={s.catCount}>
                      {cat.done}/{cat.total}
                      {pending > 0 && <Text style={{ color: "#ff9500" }}> ({pending} tertunda)</Text>}
                    </Text>
                  </View>
                  <View style={s.catTrack}>
                    <View style={[s.catFill, { width: `${pct}%` as any, backgroundColor: pct === 100 ? "#34c759" : "#6d9dfc" }]} />
                  </View>
                </View>
              );
            })
          )}
        </View>

      </ScrollView>

      <View style={s.bottomNav}>
        <TouchableOpacity style={s.navItem} onPress={openSidebar}>
          <Feather name="menu" size={22} color="#b0b3b8" />
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem} onPress={() => router.push("/screens/home")}>
          <Feather name="file-text" size={22} color="#b0b3b8" />
          <Text style={s.navText}>Tugas</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem} onPress={() => router.push("/screens/calender")}>
          <Feather name="calendar" size={22} color="#b0b3b8" />
          <Text style={s.navText}>Kalender</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem}>
          <Feather name="user" size={22} color="#4f8cff" />
          <Text style={s.activeNavText}>Milikku</Text>
        </TouchableOpacity>
      </View>

      {open && (
        <>
          <Pressable style={s.overlay} onPress={closeSidebar} />
          <Animated.View style={[s.sidebar, { transform: [{ translateX: slideAnim }] }]}>
            <View style={s.sidebarHeader}>
              <Text style={s.sidebarTitle}>My-List</Text>
            </View>
            <ScrollView>
              <TouchableOpacity style={s.rowItem}>
                <Feather name="star" size={20} color="#f5c518" />
                <Text style={s.rowText}>Bintangi Tugas</Text>
                <Text style={s.count}>{tasks.filter(t => t.starred).length}</Text>
              </TouchableOpacity>

              <View style={s.kategoriRow}>
                <Text style={s.kategoriText}>Kategori</Text>
                <Feather name="chevron-up" size={18} color="#888" />
              </View>

              {categories.map((item, i) => (
                <TouchableOpacity key={i} style={s.rowItem}
                  onPress={() => { closeSidebar(); router.push("/screens/home"); }}>
                  <Feather name="tag" size={18} color="#888" />
                  <Text style={s.rowText}>{item}</Text>
                  <Text style={s.count}>{tasks.filter(t => t.category === item).length}</Text>
                </TouchableOpacity>
              ))}

              <View style={s.divider} />

              {["Tema","Widget","Tanya-Jawab","Kritik & Saran","Ikuti Kami"].map((item, i) => (
                <TouchableOpacity key={i} style={s.rowItem}>
                  <Feather name="circle" size={18} color="#6d9dfc" />
                  <Text style={s.rowText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: "#f2f4f7" },

  profileContainer: { flexDirection: "row", alignItems: "center", marginTop: 20, marginHorizontal: 18 },
  profileImage: { width: 60, height: 60, borderRadius: 30 },
  profileName:  { fontSize: 18, fontWeight: "700" },
  profileSub:   { fontSize: 13, color: "#666", marginTop: 4 },
  todayBadge:   { backgroundColor: "#6d9dfc", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, alignItems: "center" },
  todayBadgeNum:{ color: "#fff", fontSize: 18, fontWeight: "700" },
  todayBadgeSub:{ color: "#cfe0ff", fontSize: 11, marginTop: 2 },

  title:        { fontSize: 22, fontWeight: "700", marginTop: 20, marginHorizontal: 18 },

  statsRow:     { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 18, marginTop: 15 },
  statBox:      { backgroundColor: "#e6ebf1", width: "48%", borderRadius: 16, paddingVertical: 22, alignItems: "center" },
  statNumber:   { fontSize: 30, fontWeight: "700" },
  statLabel:    { marginTop: 6, fontSize: 13, color: "#555" },

  progressTrack:{ flex: 1, height: 10, backgroundColor: "#e0e0e0", borderRadius: 5, overflow: "hidden" },
  progressFill: { height: 10, backgroundColor: "#6d9dfc", borderRadius: 5 },
  progressPct:  { fontSize: 14, fontWeight: "700", color: "#6d9dfc", minWidth: 40, textAlign: "right" },

  card:         { backgroundColor: "#e6ebf1", marginHorizontal: 18, marginTop: 16, borderRadius: 16, padding: 18 },
  cardTitle:    { fontSize: 15, fontWeight: "700", color: "#222", flex: 1 },
  rowBetween:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowCenter:    { flexDirection: "row", alignItems: "center", gap: 4 },
  dateRange:    { fontSize: 13, color: "#444", marginHorizontal: 4 },
  emptyText:    { color: "#aaa", fontSize: 13, marginTop: 12, textAlign: "center" },
  noData:       { color: "#aaa", fontSize: 13, marginTop: 8, textAlign: "center" },

  chartWrap:    { flexDirection: "row", marginTop: 16, height: 130 },
  yAxis:        { justifyContent: "space-between", paddingBottom: 18, marginRight: 6, alignItems: "flex-end" },
  yLabel:       { fontSize: 10, color: "#aaa" },
  barsArea:     { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", position: "relative" },
  horizontalLine:{ position: "absolute", left: 0, right: 0, bottom: 18, height: 1, backgroundColor: "#ccc" },
  barCol:       { alignItems: "center", width: 28 },
  bar:          { width: 18, borderRadius: 6 },
  barLabel:     { fontSize: 10, color: "#555", marginBottom: 3 },
  weekText:     { fontSize: 11, color: "#888", marginTop: 4 },

  upcomingItem: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderColor: "#d8dde6", gap: 10 },
  upcomingDot:  { width: 10, height: 10, borderRadius: 5, backgroundColor: "#6d9dfc" },
  upcomingTitle:{ fontSize: 14, fontWeight: "600", color: "#222" },
  upcomingCat:  { fontSize: 12, color: "#888", marginTop: 2 },
  upcomingDateBadge: { backgroundColor: "#eef3ff", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  upcomingDateT:{ fontSize: 12, color: "#6d9dfc", fontWeight: "600" },

  catItem:      { marginTop: 14 },
  catName:      { fontSize: 14, fontWeight: "600", color: "#333" },
  catCount:     { fontSize: 12, color: "#888" },
  catTrack:     { height: 8, backgroundColor: "#d0d8e8", borderRadius: 4, overflow: "hidden", marginTop: 6 },
  catFill:      { height: 8, borderRadius: 4 },

  bottomNav:    { position: "absolute", bottom: 0, left: 0, right: 0, height: 80, backgroundColor: "#fff", flexDirection: "row", justifyContent: "space-around", alignItems: "center", borderTopWidth: 1, borderColor: "#eee", paddingBottom: 10 },
  navItem:      { alignItems: "center" },
  navText:      { fontSize: 12, color: "#b0b3b8", marginTop: 4 },
  activeNavText:{ fontSize: 12, color: "#4f8cff", marginTop: 4, fontWeight: "600" },

  overlay:      { position: "absolute", width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.3)" },
  sidebar:      { position: "absolute", width: width * 0.85, height: "100%", backgroundColor: "#fff", borderTopRightRadius: 30, borderBottomRightRadius: 30, elevation: 20 },
  sidebarHeader:{ backgroundColor: "#6d9dfc", paddingTop: 60, paddingBottom: 30, paddingHorizontal: 20, borderTopRightRadius: 30 },
  sidebarTitle: { color: "#fff", fontSize: 22, fontWeight: "700", marginTop: 10 },
  rowItem:      { flexDirection: "row", alignItems: "center", paddingVertical: 15, paddingHorizontal: 20 },
  rowText:      { fontSize: 15, marginLeft: 16, flex: 1, color: "#333" },
  count:        { fontSize: 14, color: "#888" },
  kategoriRow:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14, marginTop: 6 },
  kategoriText: { fontSize: 14, color: "#888", fontWeight: "600" },
  divider:      { height: 1, backgroundColor: "#eee", marginVertical: 15, marginHorizontal: 20 },
});