import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function RegisterScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [errorMessage, setErrorMessage] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      setErrorMessage("Semua field wajib diisi!");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password minimal 6 karakter!");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Password tidak sama!");
      return;
    }

    try {
      const userData = {
        name,
        email,
        password,
        photo: "https://i.pravatar.cc/150?img=3",
      };

      await AsyncStorage.setItem("user", JSON.stringify(userData));

      setErrorMessage("");
      Alert.alert("Success", "Registrasi berhasil!");
      router.replace("/");
    } catch (error) {
      setErrorMessage("Gagal menyimpan data");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={[styles.title, isTablet && { fontSize: 32 }]}>
              Create Account ✨
            </Text>
            <Text style={styles.subtitle}>
              Sign up to start managing your tasks
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                maxWidth: isTablet ? 500 : "100%",
                padding: isTablet ? 35 : 25,
              },
            ]}
          >
            {errorMessage !== "" && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            <View style={styles.inputContainer}>
              <Feather name="user" size={18} color="#888" />
              <TextInput
                placeholder="Full Name"
                placeholderTextColor="#aaa"
                style={styles.input}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setErrorMessage("");
                }}
              />
            </View>

            <View style={styles.inputContainer}>
              <Feather name="mail" size={18} color="#888" />
              <TextInput
                placeholder="Email"
                placeholderTextColor="#aaa"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setErrorMessage("");
                }}
              />
            </View>

            <View style={styles.inputContainer}>
              <Feather name="lock" size={18} color="#888" />
              <TextInput
                placeholder="Password"
                placeholderTextColor="#aaa"
                secureTextEntry={!showPassword}
                style={styles.input}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setErrorMessage("");
                }}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={18}
                  color="#888"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Feather name="lock" size={18} color="#888" />
              <TextInput
                placeholder="Confirm Password"
                placeholderTextColor="#aaa"
                secureTextEntry={!showConfirmPassword}
                style={styles.input}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setErrorMessage("");
                }}
              />
              <TouchableOpacity
                onPress={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
              >
                <Feather
                  name={showConfirmPassword ? "eye-off" : "eye"}
                  size={18}
                  color="#888"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.button} onPress={handleRegister}>
              <Text style={styles.buttonText}>Register</Text>
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>
                Already have an account?
              </Text>
              <TouchableOpacity onPress={() => router.replace("/")}>
                <Text style={styles.loginButton}> Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  header: { alignItems: "center", marginBottom: 30 },
  title: { fontSize: 26, fontWeight: "bold", color: "#222" },
  subtitle: {
    fontSize: 14,
    color: "#777",
    marginTop: 6,
    textAlign: "center",
  },
  card: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 25,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 15,
    elevation: 6,
  },
  errorBox: {
    backgroundColor: "#ffe5e5",
    padding: 12,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ff4d4f",
  },
  errorText: { color: "#d90429", fontSize: 14, textAlign: "center" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f3f4f6",
    borderRadius: 14,
    paddingHorizontal: 15,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    paddingVertical: 15,
    marginLeft: 10,
    color: "#333",
  },
  button: {
    backgroundColor: "#4f8ef7",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 25,
  },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
  },
  loginText: { fontSize: 14, color: "#777" },
  loginButton: {
    fontSize: 14,
    color: "#4f8ef7",
    fontWeight: "bold",
  },
});