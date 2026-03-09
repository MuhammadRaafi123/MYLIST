import React, { useState, useRef, useCallback } from "react";
import {
  StyleSheet, Text, View, SafeAreaView, StatusBar,
  TouchableOpacity, ScrollView, Animated, Dimensions,
  Modal, TextInput,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { KeyboardAvoidingView, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width } = Dimensions.get("window");

export const TASKS_KEY      = "MY_LIST_TASKS";
export const CATEGORIES_KEY = "MY_LIST_CATEGORIES";

export type Subtask = { id: string; text: string; completed: boolean };

export type Task = {
  id: string;
  title: string;
  category: string;
  date: { day: number | null; month: number; year: number } | null;
  completed: boolean;
  starred: boolean;
  subtasks: Subtask[];   
  deadline?: string;
  timeReminder?: string;
  repeat?: string;
  notes?: string;
};

type SortOption = "date" | "created_asc" | "created_desc" | "alpha_az" | "alpha_za";

export const saveTasks = async (tasks: Task[]) => {
  try { await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks)); }
  catch (e) { console.warn(e); }
};
export const saveCategories = async (cats: string[]) => {
  try { await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats)); }
  catch (e) { console.warn(e); }
};

const DEFAULT_CATEGORIES = ["Kerja", "Pribadi", "Wishlist", "Hari ulang tahun"];

export default function HomeScreen() {
  const [sidebarOpen, setSidebarOpen]         = useState(false);
  const [modalVisible, setModalVisible]       = useState(false);
  const [taskTitle, setTaskTitle]             = useState("");
  const [modalSubtasks, setModalSubtasks]     = useState<Subtask[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Tidak Ada Kategori");
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showCategorySidebar, setShowCategorySidebar] = useState(true);
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [selectedDate, setSelectedDate]       = useState<number | null>(null);
  const today = new Date();
  const [currentMonth, setCurrentMonth]       = useState(today.getMonth());
  const [currentYear, setCurrentYear]         = useState(today.getFullYear());
  const slideAnim                             = useRef(new Animated.Value(-width)).current;
  const [activeCategory, setActiveCategory]   = useState("Semua");
  const [activeQuick, setActiveQuick]         = useState<string | null>(null);
  const [finalDate, setFinalDate]             = useState<{ day: number | null; month: number; year: number } | null>(null);
  const [tasks, setTasks]                     = useState<Task[]>([]);
  const [categories, setCategories]           = useState<string[]>(DEFAULT_CATEGORIES);
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [sortOption, setSortOption]           = useState<SortOption>("created_desc");
  const [pendingSort, setPendingSort]         = useState<SortOption>("created_desc");
  const [manageCategoryModal, setManageCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectMode, setSelectMode]           = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);
  const [showSidebarCategoryInput, setShowSidebarCategoryInput] = useState(false);
  const [sidebarNewCategory, setSidebarNewCategory] = useState("");
  const [showModalNewCategory, setShowModalNewCategory] = useState(false);
  const [modalNewCategoryName, setModalNewCategoryName] = useState("");

  const monthNames = ["JANUARI","FEBRUARI","MARET","APRIL","MEI","JUNI","JULI","AGUSTUS","SEPTEMBER","OKTOBER","NOVEMBER","DESEMBER"];

  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      try {
        const [rt, rc] = await Promise.all([
          AsyncStorage.getItem(TASKS_KEY),
          AsyncStorage.getItem(CATEGORIES_KEY),
        ]);
        if (!active) return;
        if (rt) {
          const parsed: any[] = JSON.parse(rt);
          setTasks(parsed.map(t => ({
            ...t,
            subtasks: Array.isArray(t.subtasks) ? t.subtasks
              : t.subtask ? [{ id: "m0", text: t.subtask, completed: false }]
              : [],
          })));
        }
        if (rc) setCategories(JSON.parse(rc));
      } catch (e) { console.warn(e); }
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
    if (dir === "prev") { if (currentMonth===0){setCurrentMonth(11);setCurrentYear(y=>y-1);}else setCurrentMonth(m=>m-1); }
    else { if (currentMonth===11){setCurrentMonth(0);setCurrentYear(y=>y+1);}else setCurrentMonth(m=>m+1); }
    setSelectedDate(null);
  };

  const sortedTasks = (list: Task[]) => {
    const c = [...list];
    if (sortOption==="date") return c.sort((a,b)=>{ if(!a.date)return 1;if(!b.date)return -1; return new Date(a.date.year,a.date.month,a.date.day??0).getTime()-new Date(b.date.year,b.date.month,b.date.day??0).getTime(); });
    if (sortOption==="created_asc")  return c.sort((a,b)=>Number(a.id)-Number(b.id));
    if (sortOption==="created_desc") return c.sort((a,b)=>Number(b.id)-Number(a.id));
    if (sortOption==="alpha_az")     return c.sort((a,b)=>a.title.localeCompare(b.title));
    if (sortOption==="alpha_za")     return c.sort((a,b)=>b.title.localeCompare(a.title));
    return c;
  };

  const filteredTasks = sortedTasks(tasks.filter(t => activeCategory==="Semua" || t.category===activeCategory));

  const toggleComplete = (id:string) => updateTasks(p=>p.map(t=>t.id===id?{...t,completed:!t.completed}:t));
  const toggleStar     = (id:string) => updateTasks(p=>p.map(t=>t.id===id?{...t,starred:!t.starred}:t));
  const deleteSelected = () => { updateTasks(p=>p.filter(t=>!selectedTaskIds.includes(t.id))); setSelectedTaskIds([]); setSelectMode(false); };
  const resetAll       = () => { updateTasks(()=>[]); setResetConfirmVisible(false); };

  const addModalSubtask    = () => setModalSubtasks(p=>[...p,{id:Date.now().toString(),text:"",completed:false}]);
  const updateModalSubtask = (id:string,text:string) => setModalSubtasks(p=>p.map(s=>s.id===id?{...s,text}:s));
  const removeModalSubtask = (id:string) => setModalSubtasks(p=>p.filter(s=>s.id!==id));

  const addTaskFromModal = () => {
    if (!taskTitle.trim()) return;
    updateTasks(p=>[{
      id: Date.now().toString(), title: taskTitle.trim(), category: selectedCategory,
      date: finalDate, completed: false, starred: false,
      subtasks: modalSubtasks.filter(s=>s.text.trim()),
    }, ...p]);
    setTaskTitle(""); setModalSubtasks([]); setSelectedCategory("Tidak Ada Kategori");
    setFinalDate(null); setModalVisible(false);
  };

  const addCategoryFromSidebar = () => {
    const n = sidebarNewCategory.trim();
    setShowSidebarCategoryInput(false); setSidebarNewCategory("");
    if (n) updateCategories(p=>p.includes(n)?p:[...p,n]);
  };
  const addCategoryFromModal = () => {
    const n = modalNewCategoryName.trim();
    setShowModalNewCategory(false); setModalNewCategoryName(""); setShowCategoryPicker(false);
    if (n) { updateCategories(p=>p.includes(n)?p:[...p,n]); setSelectedCategory(n); }
  };
  const addCategoryFromManage = () => {
    const n = newCategoryName.trim();
    if (n) { updateCategories(p=>p.includes(n)?p:[...p,n]); setNewCategoryName(""); }
  };

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="dark-content" />

      <View style={s.header}>
        <View style={s.categoryRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryContainer}>
            <TouchableOpacity style={[s.categoryButton, activeCategory==="Semua"&&s.activeCategory]} onPress={()=>setActiveCategory("Semua")}>
              <Text style={activeCategory==="Semua"?s.activeCategoryText:s.categoryText}>Semua</Text>
            </TouchableOpacity>
            {categories.map((item,i)=>(
              <TouchableOpacity key={i} style={[s.categoryButton, activeCategory===item&&s.activeCategory]} onPress={()=>setActiveCategory(item)}>
                <Text style={activeCategory===item?s.activeCategoryText:s.categoryText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={s.moreButton} onPress={()=>setMoreMenuVisible(true)}>
            <Feather name="more-vertical" size={20} color="#888"/>
          </TouchableOpacity>
        </View>
      </View>

      {filteredTasks.length===0 ? (
        <View style={s.emptyContainer}>
          <View style={s.emptyIconWrapper}><Feather name="clipboard" size={80} color="#6d9dfc"/></View>
          <Text style={s.emptyTitle}>Belum Ada Tugas</Text>
          <Text style={s.emptySubtitle}>Tekan tombol + untuk membuat tugas pertamamu</Text>
        </View>
      ) : (
        <ScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:20,paddingBottom:120}} showsVerticalScrollIndicator={false}>
          {selectMode && (
            <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:10,marginTop:5}}>
              <Text style={{color:"#555",fontSize:14}}>{selectedTaskIds.length} dipilih</Text>
              <TouchableOpacity onPress={deleteSelected}><Text style={{color:"#ff4d4d",fontWeight:"700"}}>Hapus</Text></TouchableOpacity>
              <TouchableOpacity onPress={()=>{setSelectMode(false);setSelectedTaskIds([]);}}><Text style={{color:"#888",fontWeight:"600"}}>Batal</Text></TouchableOpacity>
            </View>
          )}
          {filteredTasks.map(task=>(
            <TouchableOpacity key={task.id} activeOpacity={0.9}
              onLongPress={()=>{setSelectMode(true);setSelectedTaskIds([task.id]);}}
              onPress={()=>{ if(selectMode) setSelectedTaskIds(p=>p.includes(task.id)?p.filter(x=>x!==task.id):[...p,task.id]); }}
            >
              <View style={[s.taskCard, selectMode&&selectedTaskIds.includes(task.id)&&{borderWidth:2,borderColor:"#6d9dfc"}]}>
                <TouchableOpacity onPress={()=>toggleComplete(task.id)} style={[s.circle,task.completed&&s.circleCompleted]}>
                  {task.completed&&<Feather name="check" size={12} color="#fff"/>}
                </TouchableOpacity>
                <View style={{flex:1,marginLeft:12}}>
                  <TouchableOpacity onPress={()=>{ if(!selectMode) router.push({pathname:"/screens/taskDetail",params:{id:task.id}}); }}>
                    <Text style={{fontSize:16,fontWeight:"600",textDecorationLine:task.completed?"line-through":"none",opacity:task.completed?0.5:1}}>
                      {task.title}
                    </Text>
                  </TouchableOpacity>

                  {task.subtasks?.slice(0,2).map(sub=>(
                    <View key={sub.id} style={{flexDirection:"row",alignItems:"center",marginTop:3}}>
                      <View style={[s.subDot, sub.completed&&{backgroundColor:"#6d9dfc",borderColor:"#6d9dfc"}]}/>
                      <Text style={{color:"#888",fontSize:13,flex:1,textDecorationLine:sub.completed?"line-through":"none"}}>
                        {sub.text}
                      </Text>
                    </View>
                  ))}
                  {(task.subtasks?.length??0)>2&&(
                    <Text style={{color:"#aaa",fontSize:12,marginTop:2}}>+{task.subtasks.length-2} tugas sampingan lainnya</Text>
                  )}
                  <Text style={{color:"#888",marginTop:4}}>{task.category}</Text>
                  {task.date?.day&&(
                    <Text style={{color:"#6d9dfc",marginTop:4}}>
                      {task.date.day} {monthNames[task.date.month]} {task.date.year}
                    </Text>
                  )}
                </View>
                <TouchableOpacity onPress={()=>toggleStar(task.id)} style={{padding:6}}>
                  <Feather name="star" size={18} color={task.starred?"#f5c518":"#ddd"}/>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <TouchableOpacity style={s.fab} onPress={()=>setModalVisible(true)}>
        <Feather name="plus" size={26} color="#fff"/>
      </TouchableOpacity>

      <View style={s.bottomNav}>
        <TouchableOpacity style={s.navItem} onPress={openSidebar}><Feather name="menu" size={22} color="#aaa"/></TouchableOpacity>
        <TouchableOpacity style={s.navItem}>
          <Feather name="file-text" size={22} color="#6d9dfc"/>
          <Text style={s.activeNavText}>Tugas</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem} onPress={()=>router.push("/screens/calender")}>
          <Feather name="calendar" size={22} color="#aaa"/>
          <Text style={s.navText}>Kalender</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navItem} onPress={()=>router.push("/screens/profil")}>
          <Feather name="user" size={22} color="#aaa"/>
          <Text style={s.navText}>Milikku</Text>
        </TouchableOpacity>
      </View>

      {sidebarOpen&&(
        <>
          <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={closeSidebar}/>
          <Animated.View style={[s.sidebar,{left:slideAnim}]}>
            <View style={s.sidebarHeader}><Text style={s.sidebarHeaderText}>My-List</Text></View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity style={s.menuItem} onPress={closeSidebar}>
                <Feather name="star" size={20} color="#f5c518"/>
                <Text style={s.menuText}>Bintangi Tugas</Text>
                <Text style={s.countText}>{tasks.filter(t=>t.starred).length}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.sectionHeader} onPress={()=>setShowCategorySidebar(v=>!v)}>
                <Text style={s.sectionText}>Kategori</Text>
                <Feather name={showCategorySidebar?"chevron-up":"chevron-down"} size={18} color="#888"/>
              </TouchableOpacity>
              {showCategorySidebar&&categories.map((item,i)=>(
                <TouchableOpacity key={i} style={s.menuItem} onPress={()=>{setActiveCategory(item);closeSidebar();}}>
                  <Feather name="tag" size={18} color="#888"/>
                  <Text style={s.menuText}>{item}</Text>
                  <Text style={s.countText}>{tasks.filter(t=>t.category===item).length}</Text>
                </TouchableOpacity>
              ))}
              {showCategorySidebar&&!showSidebarCategoryInput&&(
                <TouchableOpacity style={s.menuItem} onPress={()=>setShowSidebarCategoryInput(true)}>
                  <Feather name="plus" size={18} color="#6d9dfc"/>
                  <Text style={[s.menuText,{color:"#6d9dfc"}]}>Buat baru</Text>
                </TouchableOpacity>
              )}
              {showCategorySidebar&&showSidebarCategoryInput&&(
                <View style={{paddingHorizontal:20,paddingBottom:10}}>
                  <TextInput placeholder="Nama kategori baru" value={sidebarNewCategory} onChangeText={setSidebarNewCategory} style={s.sidebarInput} autoFocus/>
                  <View style={{flexDirection:"row",justifyContent:"flex-end",marginTop:6}}>
                    <TouchableOpacity onPress={()=>{setShowSidebarCategoryInput(false);setSidebarNewCategory("");}} style={{marginRight:16}}>
                      <Text style={{color:"#888",fontWeight:"600"}}>Batal</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={addCategoryFromSidebar}>
                      <Text style={{color:"#6d9dfc",fontWeight:"700"}}>Simpan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              <View style={s.divider}/>
              {["Tema","Widget","Tanya-Jawab","Kritik & Saran","Ikuti Kami"].map((item,i)=>(
                <TouchableOpacity key={i} style={s.menuItem}>
                  <Feather name="circle" size={18} color="#6d9dfc"/>
                  <Text style={s.menuText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </>
      )}

      <Modal visible={moreMenuVisible} transparent animationType="fade" onRequestClose={()=>setMoreMenuVisible(false)}>
        <TouchableOpacity style={s.pickerOverlay} activeOpacity={1} onPress={()=>setMoreMenuVisible(false)}>
          <View style={[s.dropdownMenu,{position:"absolute",top:60,right:16}]}>
            <TouchableOpacity style={s.dropdownItem} onPress={()=>{setMoreMenuVisible(false);setSelectMode(true);}}>
              <Feather name="check-square" size={16} color="#555"/><Text style={s.dropdownText}>Pilih Tugas</Text>
            </TouchableOpacity>
            <View style={s.dropdownDivider}/>
            <TouchableOpacity style={s.dropdownItem} onPress={()=>{setMoreMenuVisible(false);setManageCategoryModal(true);}}>
              <Feather name="tag" size={16} color="#555"/><Text style={s.dropdownText}>Kelola Kategori</Text>
            </TouchableOpacity>
            <View style={s.dropdownDivider}/>
            <TouchableOpacity style={s.dropdownItem} onPress={()=>{setMoreMenuVisible(false);setPendingSort(sortOption);setSortModalVisible(true);}}>
              <Feather name="sliders" size={16} color="#555"/><Text style={s.dropdownText}>Sortir Tugas</Text>
            </TouchableOpacity>
            <View style={s.dropdownDivider}/>
            <TouchableOpacity style={s.dropdownItem} onPress={()=>{setMoreMenuVisible(false);setResetConfirmVisible(true);}}>
              <Feather name="trash-2" size={16} color="#ff4d4d"/><Text style={[s.dropdownText,{color:"#ff4d4d"}]}>Reset Tugas</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={resetConfirmVisible} transparent animationType="fade" onRequestClose={()=>setResetConfirmVisible(false)}>
        <View style={s.centeredOverlay}>
          <View style={s.alertBox}>
            <Feather name="alert-triangle" size={40} color="#ff4d4d" style={{alignSelf:"center",marginBottom:16}}/>
            <Text style={[s.sortTitle,{textAlign:"center"}]}>Reset Semua Tugas?</Text>
            <Text style={{color:"#888",textAlign:"center",marginBottom:24,fontSize:14,lineHeight:20}}>Semua tugas akan dihapus permanen.</Text>
            <View style={{flexDirection:"row",gap:12}}>
              <TouchableOpacity onPress={()=>setResetConfirmVisible(false)} style={{flex:1,backgroundColor:"#f0f0f0",borderRadius:14,paddingVertical:14,alignItems:"center"}}>
                <Text style={{color:"#555",fontWeight:"600",fontSize:15}}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={resetAll} style={{flex:1,backgroundColor:"#ff4d4d",borderRadius:14,paddingVertical:14,alignItems:"center"}}>
                <Text style={{color:"#fff",fontWeight:"700",fontSize:15}}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={sortModalVisible} transparent animationType="fade" onRequestClose={()=>setSortModalVisible(false)}>
        <View style={s.centeredOverlay}>
          <View style={s.sortContainer}>
            <Text style={s.sortTitle}>Tugas diurutkan berdasarkan</Text>
            {([
              {key:"date",label:"Tanggal & Waktu Jatuh Tempo"},
              {key:"created_asc",label:"Waktu Buat Tugas (Terbaru di bawah)"},
              {key:"created_desc",label:"Waktu Buat Tugas (Terbaru di atas)"},
              {key:"alpha_az",label:"Abjad A–Z"},
              {key:"alpha_za",label:"Abjad Z–A"},
            ] as {key:SortOption;label:string}[]).map(opt=>(
              <TouchableOpacity key={opt.key} style={s.sortOption} onPress={()=>setPendingSort(opt.key)}>
                <View style={[s.radioOuter,pendingSort===opt.key&&s.radioOuterActive]}>
                  {pendingSort===opt.key&&<View style={s.radioInner}/>}
                </View>
                <Text style={s.sortOptionText}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            <View style={{alignItems:"flex-end",marginTop:10}}>
              <TouchableOpacity onPress={()=>{setSortOption(pendingSort);setSortModalVisible(false);}}>
                <Text style={s.doneText}>PILIH</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={manageCategoryModal} transparent animationType="slide" onRequestClose={()=>setManageCategoryModal(false)}>
        <View style={s.centeredOverlay}>
          <View style={[s.sortContainer,{maxHeight:"75%"}]}>
            <Text style={s.sortTitle}>Kelola Kategori</Text>
            <ScrollView>
              {categories.map((cat,i)=>(
                <View key={i} style={{flexDirection:"row",alignItems:"center",paddingVertical:12,borderBottomWidth:1,borderColor:"#f0f0f0"}}>
                  <Feather name="tag" size={16} color="#888"/>
                  <Text style={{flex:1,marginLeft:12,fontSize:15,color:"#333"}}>{cat}</Text>
                  <TouchableOpacity onPress={()=>updateCategories(p=>p.filter(c=>c!==cat))}>
                    <Feather name="trash-2" size={16} color="#ff4d4d"/>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <View style={{flexDirection:"row",alignItems:"center",marginTop:14}}>
              <TextInput placeholder="Nama kategori baru" value={newCategoryName} onChangeText={setNewCategoryName} style={[s.sidebarInput,{flex:1,marginRight:10}]}/>
              <TouchableOpacity onPress={addCategoryFromManage} style={{backgroundColor:"#6d9dfc",borderRadius:10,padding:10}}>
                <Feather name="plus" size={16} color="#fff"/>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={()=>setManageCategoryModal(false)} style={{alignItems:"center",marginTop:14}}>
              <Text style={{color:"#888",fontWeight:"600"}}>TUTUP</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>


      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={()=>setModalVisible(false)}>
        <View style={s.newModalOverlay}>
          <TouchableOpacity style={{flex:1}} activeOpacity={1} onPress={()=>setModalVisible(false)}/>
          <KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":undefined}>
            <View style={s.newModalContainer}>
              <View style={s.modalHandle}/>
              <TextInput
                placeholder="Masukkan tugas baru di sini" placeholderTextColor="#444"
                value={taskTitle} onChangeText={setTaskTitle}
                style={s.bigInput} multiline
              />

              {modalSubtasks.map((sub,idx)=>(
                <View key={sub.id} style={s.subtaskRow}>
                  <View style={s.subtaskCircle}/>
                  <TextInput
                    placeholder={`Tugas sampingan ${idx+1}`}
                    placeholderTextColor="#aaa"
                    value={sub.text}
                    onChangeText={text=>updateModalSubtask(sub.id,text)}
                    style={s.subtaskInput}
                  />
                  <TouchableOpacity onPress={()=>removeModalSubtask(sub.id)}>
                    <Feather name="x" size={18} color="#888"/>
                  </TouchableOpacity>
                </View>
              ))}
              <View style={s.toolbarRow}>
                <TouchableOpacity style={s.categoryChip} onPress={()=>setShowCategoryPicker(true)}>
                  <Text style={s.categoryChipText}>{selectedCategory}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.iconButton} onPress={()=>setCalendarModalVisible(true)}>
                  <Feather name="calendar" size={22} color="#9aa0a6"/>
                </TouchableOpacity>
                <TouchableOpacity style={s.iconButton} onPress={addModalSubtask}>
                  <Feather name="share-2" size={22} color="#9aa0a6"/>
                </TouchableOpacity>
                <TouchableOpacity style={s.iconButton}><Feather name="shopping-bag" size={22} color="#9aa0a6"/></TouchableOpacity>
                <TouchableOpacity style={s.sendButton} onPress={addTaskFromModal}>
                  <Feather name="arrow-up" size={22} color="#fff"/>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>


      <Modal visible={showCategoryPicker} transparent animationType="fade">
        <TouchableOpacity style={s.pickerOverlay} activeOpacity={1} onPress={()=>{setShowCategoryPicker(false);setShowModalNewCategory(false);}}>
          <View style={s.pickerContainer}>
            {categories.map((item,i)=>(
              <TouchableOpacity key={i} style={[s.pickerItem,selectedCategory===item&&{backgroundColor:"#edf3ff"}]}
                onPress={()=>{setSelectedCategory(item);setShowCategoryPicker(false);setShowModalNewCategory(false);}}>
                <Text style={[s.pickerText,selectedCategory===item&&{color:"#6d9dfc",fontWeight:"600"}]}>{item}</Text>
              </TouchableOpacity>
            ))}
            {!showModalNewCategory ? (
              <TouchableOpacity style={[s.pickerItem,s.newCategoryItem]} onPress={()=>setShowModalNewCategory(true)}>
                <Text style={s.newCategoryText}>+ Buat Baru</Text>
              </TouchableOpacity>
            ) : (
              <View style={{paddingHorizontal:16,paddingVertical:10}}>
                <TextInput placeholder="Nama kategori baru" value={modalNewCategoryName} onChangeText={setModalNewCategoryName} style={s.sidebarInput} autoFocus/>
                <View style={{flexDirection:"row",justifyContent:"flex-end",marginTop:8}}>
                  <TouchableOpacity onPress={()=>{setShowModalNewCategory(false);setModalNewCategoryName("");}} style={{marginRight:16}}>
                    <Text style={{color:"#888",fontWeight:"600"}}>Batal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={addCategoryFromModal}>
                    <Text style={{color:"#6d9dfc",fontWeight:"700"}}>Simpan</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={calendarModalVisible} transparent animationType="fade">
        <TouchableOpacity style={s.calendarOverlay} activeOpacity={1} onPress={()=>setCalendarModalVisible(false)}>
          <View style={s.calendarContainer} onStartShouldSetResponder={()=>true}>
            <View style={s.calendarHeader}>
              <TouchableOpacity onPress={()=>changeMonth("prev")}><Feather name="chevron-left" size={22} color="#555"/></TouchableOpacity>
              <Text style={s.calendarTitle}>{monthNames[currentMonth]} {currentYear}</Text>
              <TouchableOpacity onPress={()=>changeMonth("next")}><Feather name="chevron-right" size={22} color="#555"/></TouchableOpacity>
            </View>
            <View style={s.daysRow}>
              {["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map((d,i)=><Text key={i} style={s.dayText}>{d}</Text>)}
            </View>
            <View style={s.datesGrid}>
              {Array.from({length:42}).map((_,index)=>{
                const fd=new Date(currentYear,currentMonth,1).getDay();
                const dim=new Date(currentYear,currentMonth+1,0).getDate();
                const dpm=new Date(currentYear,currentMonth,0).getDate();
                const dn=index-fd+1;
                let disp:number; let isCur=true;
                if(dn<=0){disp=dpm+dn;isCur=false;}
                else if(dn>dim){disp=dn-dim;isCur=false;}
                else disp=dn;
                const isSel=isCur&&disp===selectedDate;
                return (
                  <TouchableOpacity key={index} style={[s.dateItem,isSel&&s.selectedDate]} onPress={()=>{if(isCur)setSelectedDate(disp);}}>
                    <Text style={[s.dateText,!isCur&&{color:"#bbb"},isSel&&{color:"#fff",fontWeight:"600"}]}>{disp}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={s.quickRow}>
              <TouchableOpacity onPress={()=>{setSelectedDate(null);setActiveQuick("none");setCalendarModalVisible(false);}}>
                <Text style={[s.quickBtn,activeQuick==="none"&&s.quickBtnSelected]}>Tidak ada tanggal</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>{setSelectedDate(today.getDate());setCurrentMonth(today.getMonth());setCurrentYear(today.getFullYear());setActiveQuick("today");}}>
                <Text style={[s.quickBtn,activeQuick==="today"&&s.quickBtnSelected]}>Hari ini</Text>
              </TouchableOpacity>
            </View>
            <View style={s.quickRow}>
              <TouchableOpacity onPress={()=>{const t=new Date();t.setDate(today.getDate()+1);setSelectedDate(t.getDate());setCurrentMonth(t.getMonth());setCurrentYear(t.getFullYear());setActiveQuick("tomorrow");}}>
                <Text style={[s.quickBtn,activeQuick==="tomorrow"&&s.quickBtnSelected]}>Besok</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>{const t=new Date();t.setDate(today.getDate()+3);setSelectedDate(t.getDate());setCurrentMonth(t.getMonth());setCurrentYear(t.getFullYear());setActiveQuick("3days");}}>
                <Text style={[s.quickBtn,activeQuick==="3days"&&s.quickBtnSelected]}>3 Hari Kemudian</Text>
              </TouchableOpacity>
            </View>
            <View style={s.calendarFooter}>
              <TouchableOpacity onPress={()=>{setSelectedDate(null);setCalendarModalVisible(false);}}>
                <Text style={s.cancelText}>BATAL</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>{if(selectedDate)setFinalDate({day:selectedDate,month:currentMonth,year:currentYear});setCalendarModalVisible(false);}}>
                <Text style={s.doneText}>SELESAI</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:"#f4f6fb"},
  header:{paddingTop:15},
  categoryRow:{flexDirection:"row",alignItems:"center"},
  categoryContainer:{paddingLeft:16,paddingRight:10,paddingBottom:12,alignItems:"center"},
  categoryButton:{paddingVertical:8,paddingHorizontal:18,borderRadius:25,backgroundColor:"#e4e9f2",marginRight:10},
  activeCategory:{backgroundColor:"#6d9dfc"},
  categoryText:{fontSize:13,color:"#555"},
  activeCategoryText:{fontSize:13,color:"#fff",fontWeight:"600"},
  moreButton:{paddingHorizontal:16},
  emptyContainer:{flex:1,justifyContent:"center",alignItems:"center",paddingHorizontal:40},
  emptyIconWrapper:{backgroundColor:"#e6edfb",padding:30,borderRadius:100,marginBottom:22},
  emptyTitle:{fontSize:20,fontWeight:"700",marginBottom:8},
  emptySubtitle:{fontSize:14,color:"#666",textAlign:"center",lineHeight:20},
  taskCard:{backgroundColor:"#fff",padding:18,borderRadius:18,marginBottom:15,elevation:2,flexDirection:"row",alignItems:"flex-start"},
  subDot:{width:10,height:10,borderRadius:5,borderWidth:2,borderColor:"#bbb",marginRight:8,marginTop:2},
  fab:{position:"absolute",bottom:100,right:20,backgroundColor:"#6d9dfc",width:60,height:60,borderRadius:30,justifyContent:"center",alignItems:"center",elevation:8,shadowColor:"#000",shadowOpacity:0.2,shadowRadius:6,shadowOffset:{width:0,height:3}},
  bottomNav:{position:"absolute",bottom:0,left:0,right:0,height:80,backgroundColor:"#fff",flexDirection:"row",justifyContent:"space-around",alignItems:"center",borderTopWidth:1,borderColor:"#eee",paddingBottom:10},
  navItem:{alignItems:"center"},
  navText:{fontSize:12,color:"#aaa",marginTop:4},
  activeNavText:{fontSize:12,color:"#6d9dfc",marginTop:4,fontWeight:"600"},
  overlay:{position:"absolute",width:"100%",height:"100%",backgroundColor:"rgba(0,0,0,0.4)"},
  sidebar:{position:"absolute",width:width*0.85,height:"100%",backgroundColor:"#fff",borderTopRightRadius:30,borderBottomRightRadius:30,elevation:25,shadowColor:"#000",shadowOpacity:0.25,shadowRadius:15,shadowOffset:{width:5,height:0}},
  sidebarHeader:{backgroundColor:"#6d9dfc",paddingTop:60,paddingBottom:30,paddingHorizontal:20,borderTopRightRadius:30},
  sidebarHeaderText:{color:"#fff",fontSize:22,fontWeight:"700",marginTop:10},
  menuItem:{flexDirection:"row",alignItems:"center",paddingVertical:15,paddingHorizontal:20},
  menuText:{fontSize:15,marginLeft:18,flex:1,color:"#333"},
  countText:{fontSize:14,color:"#888"},
  sectionHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:20,paddingVertical:14,marginTop:10},
  sectionText:{fontSize:14,color:"#888",fontWeight:"600"},
  divider:{height:1,backgroundColor:"#eee",marginVertical:15,marginHorizontal:20},
  sidebarInput:{backgroundColor:"#f0f0f0",borderRadius:12,paddingHorizontal:14,paddingVertical:10,fontSize:14},
  dropdownMenu:{backgroundColor:"#fff",borderRadius:14,width:210,elevation:10,shadowColor:"#000",shadowOpacity:0.15,shadowRadius:10,shadowOffset:{width:0,height:4},overflow:"hidden"},
  dropdownItem:{flexDirection:"row",alignItems:"center",paddingVertical:14,paddingHorizontal:18},
  dropdownText:{fontSize:15,color:"#333",marginLeft:12},
  dropdownDivider:{height:1,backgroundColor:"#f0f0f0"},
  centeredOverlay:{flex:1,backgroundColor:"rgba(0,0,0,0.4)",justifyContent:"center",alignItems:"center"},
  alertBox:{backgroundColor:"#fff",borderRadius:24,paddingHorizontal:24,paddingVertical:28,width:"88%"},
  sortContainer:{backgroundColor:"#fff",borderRadius:24,paddingHorizontal:24,paddingVertical:28,width:"88%"},
  sortTitle:{fontSize:18,fontWeight:"700",marginBottom:20,color:"#222"},
  sortOption:{flexDirection:"row",alignItems:"center",paddingVertical:14},
  sortOptionText:{fontSize:15,color:"#333",flex:1,marginLeft:14},
  radioOuter:{width:22,height:22,borderRadius:11,borderWidth:2,borderColor:"#ccc",justifyContent:"center",alignItems:"center"},
  radioOuterActive:{borderColor:"#6d9dfc"},
  radioInner:{width:12,height:12,borderRadius:6,backgroundColor:"#6d9dfc"},
  newModalOverlay:{flex:1,backgroundColor:"rgba(0,0,0,0.4)",justifyContent:"flex-end"},
  newModalContainer:{backgroundColor:"#e9e9e9",paddingHorizontal:20,paddingTop:15,paddingBottom:25,borderTopLeftRadius:30,borderTopRightRadius:30},
  modalHandle:{width:50,height:5,backgroundColor:"#c4c4c4",borderRadius:10,alignSelf:"center",marginBottom:15},
  bigInput:{backgroundColor:"#dcdcdc",borderRadius:20,padding:20,fontSize:18,minHeight:80,maxHeight:140,textAlignVertical:"top",marginBottom:8},
  subtaskRow:{flexDirection:"row",alignItems:"center",backgroundColor:"#dcdcdc",borderRadius:14,paddingHorizontal:14,paddingVertical:10,marginBottom:8},
  subtaskCircle:{width:18,height:18,borderRadius:9,borderWidth:2,borderColor:"#6d9dfc",marginRight:10},
  subtaskInput:{flex:1,fontSize:14,color:"#333"},
  toolbarRow:{flexDirection:"row",alignItems:"center",marginTop:4},
  categoryChip:{backgroundColor:"#d3d3d3",paddingVertical:10,paddingHorizontal:18,borderRadius:20,marginRight:12},
  categoryChipText:{fontSize:14,color:"#111"},
  iconButton:{marginRight:16},
  sendButton:{marginLeft:"auto",backgroundColor:"#6d9dfc",width:50,height:50,borderRadius:25,justifyContent:"center",alignItems:"center"},
  pickerOverlay:{flex:1,backgroundColor:"rgba(0,0,0,0.3)",justifyContent:"center",alignItems:"center"},
  pickerContainer:{width:"80%",backgroundColor:"#fff",borderRadius:20,paddingVertical:10},
  pickerItem:{paddingVertical:15,paddingHorizontal:20,flexDirection:"row",alignItems:"center"},
  pickerText:{fontSize:16,color:"#333"},
  newCategoryItem:{borderTopWidth:1,borderColor:"#eee"},
  newCategoryText:{fontSize:16,color:"#6d9dfc",fontWeight:"600"},
  calendarOverlay:{flex:1,backgroundColor:"rgba(0,0,0,0.4)",justifyContent:"center",alignItems:"center"},
  calendarContainer:{backgroundColor:"#f5f5f5",marginHorizontal:20,borderRadius:30,paddingTop:20,paddingBottom:25,paddingHorizontal:18},
  calendarHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:10,marginBottom:15},
  calendarTitle:{fontSize:18,fontWeight:"600",letterSpacing:1},
  daysRow:{flexDirection:"row",justifyContent:"space-between",marginBottom:10},
  dayText:{width:30,textAlign:"center",fontWeight:"500",color:"#444"},
  datesGrid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between"},
  dateItem:{width:"14.2%",aspectRatio:1,justifyContent:"center",alignItems:"center",marginVertical:6},
  selectedDate:{backgroundColor:"#6d9dfc",borderRadius:50},
  dateText:{fontSize:16,color:"#000"},
  quickRow:{flexDirection:"row",flexWrap:"wrap",marginBottom:10},
  quickBtn:{backgroundColor:"#e0e0e0",paddingVertical:8,paddingHorizontal:14,borderRadius:10,marginRight:10,marginBottom:8},
  quickBtnSelected:{backgroundColor:"#6d9dfc",color:"#fff"},
  calendarFooter:{flexDirection:"row",justifyContent:"flex-end",marginTop:20},
  cancelText:{marginRight:25,color:"#888",fontWeight:"600"},
  doneText:{color:"#6d9dfc",fontWeight:"700"},
  circle:{width:22,height:22,borderRadius:11,borderWidth:2,borderColor:"#6d9dfc",justifyContent:"center",alignItems:"center",marginTop:2},
  circleCompleted:{backgroundColor:"#6d9dfc"},
});