import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "./lib/supabase";

// Sık görülen Supabase hatalarını Türkçeleştir.
function cevirHata(msg = "") {
  if (/Invalid login credentials/i.test(msg)) return "E-posta veya şifre hatalı.";
  if (/already registered/i.test(msg)) return "Bu e-posta zaten kayıtlı. Giriş yapmayı dene.";
  if (/Password should be/i.test(msg)) return "Şifre en az 6 karakter olmalı.";
  if (/Unable to validate email/i.test(msg)) return "Geçerli bir e-posta gir.";
  return msg;
}

// ============ GİRİŞ / KAYIT EKRANI ============
function AuthScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState(true);
  const [busy, setBusy] = useState(false);

  async function login() {
    setBusy(true);
    setError(false);
    setMsg("Giriş yapılıyor...");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(true);
      setMsg(cevirHata(error.message));
    }
    setBusy(false);
  }

  async function signup() {
    if (!email.trim() || password.length < 6) {
      setError(true);
      setMsg("Geçerli bir e-posta ve en az 6 karakterlik şifre gir.");
      return;
    }
    setBusy(true);
    setError(false);
    setMsg("Hesap oluşturuluyor...");
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) {
      setError(true);
      setMsg(cevirHata(error.message));
    } else if (!data.session) {
      setMsg("Hesap oluşturuldu. Şimdi giriş yapabilirsin.");
    }
    setBusy(false);
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>📝 Yapılacaklar</Text>
      <Text style={styles.intro}>Görevlerini kaydetmek için giriş yap veya hesap oluştur.</Text>

      <TextInput
        style={styles.input}
        placeholder="E-posta"
        placeholderTextColor="#999"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Şifre (en az 6 karakter)"
        placeholderTextColor="#999"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <View style={styles.authButtons}>
        <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={login} disabled={busy}>
          <Text style={styles.btnPrimaryText}>Giriş Yap</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={signup} disabled={busy}>
          <Text style={styles.btnSecondaryText}>Kayıt Ol</Text>
        </TouchableOpacity>
      </View>

      {msg ? <Text style={[styles.authMsg, { color: error ? "#ff6b6b" : "#2e9e5b" }]}>{msg}</Text> : null}
    </View>
  );
}

// ============ GÖREV EKRANI ============
function TodoScreen({ session }) {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTodos();
  }, []);

  async function loadTodos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("inserted_at", { ascending: true });
    if (!error) setTodos(data);
    setLoading(false);
  }

  async function addTodo() {
    const t = text.trim();
    if (!t) return;
    setText("");
    const { data, error } = await supabase.from("todos").insert({ text: t }).select().single();
    if (!error) setTodos((prev) => [...prev, data]);
  }

  async function toggle(item) {
    const { data, error } = await supabase
      .from("todos")
      .update({ completed: !item.completed })
      .eq("id", item.id)
      .select()
      .single();
    if (!error) setTodos((prev) => prev.map((t) => (t.id === item.id ? data : t)));
  }

  async function remove(id) {
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (!error) setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  async function clearCompleted() {
    const { error } = await supabase.from("todos").delete().eq("completed", true);
    if (!error) setTodos((prev) => prev.filter((t) => !t.completed));
  }

  const filtered = todos.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });
  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <View style={styles.card}>
      <View style={styles.userBar}>
        <Text style={styles.userEmail} numberOfLines={1}>{session.user.email}</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => supabase.auth.signOut()}>
          <Text style={styles.logoutText}>Çıkış</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>📝 Yapılacaklar</Text>

      <View style={styles.todoForm}>
        <TextInput
          style={styles.todoInput}
          placeholder="Yeni bir görev ekle..."
          placeholderTextColor="#999"
          value={text}
          onChangeText={setText}
          onSubmitEditing={addTodo}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addBtn} onPress={addTodo}>
          <Text style={styles.addBtnText}>Ekle</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filters}>
        {[
          ["all", "Tümü"],
          ["active", "Aktif"],
          ["completed", "Tamamlanan"],
        ].map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[styles.filterBtn, filter === key && styles.filterBtnActive]}
            onPress={() => setFilter(key)}
          >
            <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color="#667eea" style={{ marginVertical: 24 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          style={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>Görev yok 🎉</Text>}
          renderItem={({ item }) => (
            <View style={styles.todoItem}>
              <TouchableOpacity style={styles.checkbox} onPress={() => toggle(item)}>
                <Text style={styles.checkMark}>{item.completed ? "✓" : ""}</Text>
              </TouchableOpacity>
              <Text style={[styles.todoText, item.completed && styles.todoTextDone]}>{item.text}</Text>
              <TouchableOpacity onPress={() => remove(item.id)}>
                <Text style={styles.deleteBtn}>×</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      <View style={styles.footer}>
        <Text style={styles.count}>{remaining} görev kaldı</Text>
        <TouchableOpacity onPress={clearCompleted}>
          <Text style={styles.clearText}>Tamamlananları temizle</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============ KÖK BİLEŞEN ============
export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        {!ready ? (
          <ActivityIndicator color="#fff" size="large" />
        ) : session ? (
          <TodoScreen session={session} />
        ) : (
          <AuthScreen />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#5b3c9b", justifyContent: "center" },
  flex: { flex: 1, justifyContent: "center" },
  card: {
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 16,
    padding: 22,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 6,
    maxHeight: "90%",
  },
  title: { fontSize: 26, fontWeight: "700", textAlign: "center", color: "#333", marginBottom: 12 },
  intro: { textAlign: "center", color: "#666", marginBottom: 16 },

  input: {
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 10,
    color: "#333",
  },
  authButtons: { flexDirection: "row", gap: 8, marginTop: 4 },
  btn: { flex: 1, paddingVertical: 13, borderRadius: 8, alignItems: "center" },
  btnPrimary: { backgroundColor: "#667eea" },
  btnPrimaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  btnSecondary: { backgroundColor: "#f0f0f0" },
  btnSecondaryText: { color: "#444", fontSize: 16, fontWeight: "600" },
  authMsg: { textAlign: "center", marginTop: 12, fontSize: 14 },

  userBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  userEmail: { flex: 1, color: "#555", fontSize: 14, marginRight: 8 },
  logoutBtn: { borderWidth: 1, borderColor: "#ddd", borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  logoutText: { color: "#666", fontSize: 13 },

  todoForm: { flexDirection: "row", gap: 8, marginBottom: 16 },
  todoInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    color: "#333",
  },
  addBtn: { backgroundColor: "#667eea", borderRadius: 8, paddingHorizontal: 18, justifyContent: "center" },
  addBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },

  filters: { flexDirection: "row", gap: 8, marginBottom: 8 },
  filterBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, backgroundColor: "#f0f0f0", alignItems: "center" },
  filterBtnActive: { backgroundColor: "#667eea" },
  filterText: { color: "#666", fontSize: 14 },
  filterTextActive: { color: "#fff" },

  list: { flexGrow: 0 },
  empty: { textAlign: "center", color: "#bbb", paddingVertical: 24, fontStyle: "italic" },
  todoItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#667eea",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  checkMark: { color: "#667eea", fontSize: 16, fontWeight: "700" },
  todoText: { flex: 1, fontSize: 16, color: "#333" },
  todoTextDone: { textDecorationLine: "line-through", color: "#aaa" },
  deleteBtn: { color: "#ff6b6b", fontSize: 26, paddingHorizontal: 6 },

  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  count: { color: "#888", fontSize: 13 },
  clearText: { color: "#667eea", fontSize: 13 },
});
