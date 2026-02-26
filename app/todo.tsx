import AsyncStorage from "@react-native-async-storage/async-storage";
import { useState, useEffect, useRef } from "react";
import {
    ScrollView,
    View,
    Text,
    TouchableOpacity,
    Animated,
    StyleSheet,
    TextInput as RNTextInput,
    KeyboardAvoidingView,
    Platform,
    Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

type Todo = {
    id: string;
    title: string;
    completed: boolean;
};

// ── Animated Todo Card ───────────────────────────────────────────────────────
function TodoCard({
    todo,
    onToggle,
    onEdit,
    onDelete,
    isEditing,
    editText,
    onEditChange,
    onSaveEdit,
}: {
    todo: Todo;
    onToggle: () => void;
    onEdit: () => void;
    onDelete: () => void;
    isEditing: boolean;
    editText: string;
    onEditChange: (t: string) => void;
    onSaveEdit: () => void;
}) {
    const scale = useRef(new Animated.Value(1)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.spring(opacity, {
            toValue: 1,
            useNativeDriver: true,
            tension: 60,
            friction: 8,
        }).start();
    }, []);

    const handlePress = () => {
        Animated.sequence([
            Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, tension: 300 }),
            Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 300 }),
        ]).start();
        onToggle();
    };

    return (
        <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
            {isEditing ? (
                <View style={styles.editContainer}>
                    <RNTextInput
                        value={editText}
                        onChangeText={onEditChange}
                        style={styles.editInput}
                        autoFocus
                        selectionColor={ACCENT}
                        placeholderTextColor="#666"
                    />
                    <TouchableOpacity style={styles.saveBtn} onPress={onSaveEdit}>
                        <Text style={styles.saveBtnText}>Save</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handlePress}
                    style={styles.cardInner}
                >
                    {/* Checkbox */}
                    <View style={[styles.checkbox, todo.completed && styles.checkboxDone]}>
                        {todo.completed && <Text style={styles.checkmark}>✓</Text>}
                    </View>

                    {/* Title */}
                    <Text
                        style={[styles.todoTitle, todo.completed && styles.todoTitleDone]}
                        numberOfLines={2}
                    >
                        {todo.title}
                    </Text>

                    {/* Actions */}
                    <View style={styles.actions}>
                        <TouchableOpacity onPress={onEdit} style={styles.actionBtn}>
                            <Text style={styles.actionIcon}>✎</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onDelete} style={[styles.actionBtn, styles.deleteBtn]}>
                            <Text style={[styles.actionIcon, styles.deleteIcon]}>✕</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            )}
        </Animated.View>
    );
}

// ── Main Screen ──────────────────────────────────────────────────────────────
const ACCENT = "#6EE7B7"; // mint green
const BG = "#0F0F13";
const SURFACE = "#1A1A22";
const SURFACE2 = "#22222E";
const TEXT = "#F0F0F5";
const MUTED = "#5A5A72";

export default function TodoList() {
    const [todo, setTodo] = useState<Todo[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [editId, setEditId] = useState<string | null>(null);
    const [editText, setEditText] = useState("");

    const headerAnim = useRef(new Animated.Value(-30)).current;
    const headerOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        loadTodo();
        Animated.parallel([
            Animated.spring(headerAnim, { toValue: 0, useNativeDriver: true, tension: 60 }),
            Animated.timing(headerOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        ]).start();
    }, []);

    async function loadTodo() {
        const storeTodos = await AsyncStorage.getItem("todo");
        if (storeTodos) setTodo(JSON.parse(storeTodos));
        setLoading(false);
    }

    async function addTodo() {
        if (!input.trim()) return;
        const newTodo: Todo = { id: Date.now().toString(), title: input.trim(), completed: false };
        const updated = [newTodo, ...todo];
        setTodo(updated);
        setInput("");
        await AsyncStorage.setItem("todo", JSON.stringify(updated));
    }

    async function deletedTodo(id: string) {
        const updated = todo.filter((t) => t.id !== id);
        setTodo(updated);
        await AsyncStorage.setItem("todo", JSON.stringify(updated));
    }

    async function toggleTodo(id: string) {
        const updated = todo.map((t) =>
            t.id === id ? { ...t, completed: !t.completed } : t
        );
        setTodo(updated);
        await AsyncStorage.setItem("todo", JSON.stringify(updated));
    }

    function startEdit(t: Todo) {
        setEditId(t.id);
        setEditText(t.title);
    }

    async function saveEdit(id: string) {
        if (!editText.trim()) return;
        const updated = todo.map((item) =>
            item.id === id ? { ...item, title: editText.trim() } : item
        );
        setTodo(updated);
        setEditId(null);
        setEditText("");
        await AsyncStorage.setItem("todo", JSON.stringify(updated));
    }

    const done = todo.filter((t) => t.completed).length;
    const total = todo.length;

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingWrap}>
                    <Text style={styles.loadingText}>Loading…</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                {/* ── Header ── */}
                <Animated.View
                    style={[
                        styles.header,
                        { opacity: headerOpacity, transform: [{ translateY: headerAnim }] },
                    ]}
                >
                    <Text style={styles.headerLabel}>MY TASKS</Text>
                    <Text style={styles.headerTitle}>Todo List</Text>
                    {total > 0 && (
                        <View style={styles.progressWrap}>
                            <View style={styles.progressBar}>
                                <View
                                    style={[
                                        styles.progressFill,
                                        { width: `${Math.round((done / total) * 100)}%` as any },
                                    ]}
                                />
                            </View>
                            <Text style={styles.progressText}>
                                {done}/{total} done
                            </Text>
                        </View>
                    )}
                </Animated.View>

                {/* ── Input ── */}
                <View style={styles.inputRow}>
                    <RNTextInput
                        value={input}
                        onChangeText={setInput}
                        placeholder="Add a new task…"
                        placeholderTextColor={MUTED}
                        style={styles.input}
                        onSubmitEditing={addTodo}
                        returnKeyType="done"
                        selectionColor={ACCENT}
                    />
                    <TouchableOpacity
                        style={[styles.addBtn, !input.trim() && styles.addBtnDisabled]}
                        onPress={addTodo}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.addBtnText}>+</Text>
                    </TouchableOpacity>
                </View>

                {/* ── List ── */}
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {todo.length === 0 ? (
                        <View style={styles.emptyWrap}>
                            <Text style={styles.emptyIcon}>✦</Text>
                            <Text style={styles.emptyText}>No tasks yet</Text>
                            <Text style={styles.emptySubtext}>Add something above to get started</Text>
                        </View>
                    ) : (
                        todo.map((item) => (
                            <TodoCard
                                key={item.id}
                                todo={item}
                                onToggle={() => toggleTodo(item.id)}
                                onEdit={() => startEdit(item)}
                                onDelete={() => deletedTodo(item.id)}
                                isEditing={editId === item.id}
                                editText={editText}
                                onEditChange={setEditText}
                                onSaveEdit={() => saveEdit(item.id)}
                            />
                        ))
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: BG,
    },
    loadingWrap: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: {
        color: MUTED,
        fontSize: 16,
        fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
        letterSpacing: 1,
    },

    // Header
    header: {
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: 24,
    },
    headerLabel: {
        color: ACCENT,
        fontSize: 11,
        letterSpacing: 3,
        fontWeight: "700",
        marginBottom: 4,
    },
    headerTitle: {
        color: TEXT,
        fontSize: 34,
        fontWeight: "800",
        fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
        letterSpacing: -0.5,
        marginBottom: 16,
    },
    progressWrap: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    progressBar: {
        flex: 1,
        height: 4,
        backgroundColor: SURFACE2,
        borderRadius: 99,
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        backgroundColor: ACCENT,
        borderRadius: 99,
    },
    progressText: {
        color: MUTED,
        fontSize: 12,
        fontWeight: "600",
        minWidth: 52,
        textAlign: "right",
    },

    // Input Row
    inputRow: {
        flexDirection: "row",
        marginHorizontal: 20,
        marginBottom: 16,
        gap: 10,
    },
    input: {
        flex: 1,
        backgroundColor: SURFACE,
        borderRadius: 14,
        paddingHorizontal: 18,
        paddingVertical: 14,
        color: TEXT,
        fontSize: 16,
        borderWidth: 1.5,
        borderColor: SURFACE2,
    },
    addBtn: {
        backgroundColor: ACCENT,
        width: 52,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
    },
    addBtnDisabled: {
        opacity: 0.35,
    },
    addBtnText: {
        color: "#0F0F13",
        fontSize: 26,
        fontWeight: "300",
        lineHeight: 30,
    },

    // List
    list: {
        paddingHorizontal: 20,
        paddingBottom: 32,
        gap: 10,
    },

    // Card
    card: {
        backgroundColor: SURFACE,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: SURFACE2,
        overflow: "hidden",
    },
    cardInner: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 14,
        gap: 12,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: MUTED,
        justifyContent: "center",
        alignItems: "center",
        flexShrink: 0,
    },
    checkboxDone: {
        backgroundColor: ACCENT,
        borderColor: ACCENT,
    },
    checkmark: {
        color: "#0F0F13",
        fontSize: 13,
        fontWeight: "800",
    },
    todoTitle: {
        flex: 1,
        color: TEXT,
        fontSize: 15.5,
        fontWeight: "500",
        lineHeight: 21,
    },
    todoTitleDone: {
        color: MUTED,
        textDecorationLine: "line-through",
    },
    actions: {
        flexDirection: "row",
        gap: 4,
    },
    actionBtn: {
        width: 34,
        height: 34,
        borderRadius: 9,
        backgroundColor: SURFACE2,
        justifyContent: "center",
        alignItems: "center",
    },
    deleteBtn: {
        backgroundColor: "rgba(248,113,113,0.12)",
    },
    actionIcon: {
        color: MUTED,
        fontSize: 14,
    },
    deleteIcon: {
        color: "#F87171",
    },

    // Edit
    editContainer: {
        padding: 12,
        gap: 8,
    },
    editInput: {
        backgroundColor: SURFACE2,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        color: TEXT,
        fontSize: 15,
        borderWidth: 1.5,
        borderColor: ACCENT,
    },
    saveBtn: {
        backgroundColor: ACCENT,
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: "center",
    },
    saveBtnText: {
        color: "#0F0F13",
        fontWeight: "700",
        fontSize: 14,
    },

    // Empty
    emptyWrap: {
        marginTop: 64,
        alignItems: "center",
        gap: 8,
    },
    emptyIcon: {
        color: ACCENT,
        fontSize: 32,
        marginBottom: 8,
    },
    emptyText: {
        color: TEXT,
        fontSize: 18,
        fontWeight: "700",
    },
    emptySubtext: {
        color: MUTED,
        fontSize: 14,
    },
});