// LEARNIQUE – Benutzerkonten
import { supabase } from "./supabase.js";

export function initAuth(onSession) {
    const $ = id => document.getElementById(id);
    const authForm = $("authForm");
    const usernameInput = $("username");
    const emailInput = $("email");
    const passwordInput = $("password");
    const submitBtn = $("submitBtn");
    const authMessage = $("authMessage");
    const togglePassword = $("togglePassword");

    let mode = "register";
    let busy = false;

    function showMessage(message, type = "") {
        authMessage.textContent = message;
        authMessage.className = type;
    }

    function setMode(newMode) {
        if (busy) return;
        mode = newMode;
        const login = mode === "login";
        showMessage("");
        passwordInput.value = "";
        passwordInput.type = "password";
        togglePassword.textContent = "Anzeigen";
        $("showLogin").classList.toggle("active", login);
        $("showRegister").classList.toggle("active", !login);
        $("usernameGroup").hidden = login;
        usernameInput.required = !login;
        usernameInput.disabled = login;
        passwordInput.autocomplete = login ? "current-password" : "new-password";
        if (login) passwordInput.removeAttribute("minlength");
        else passwordInput.minLength = 8;
        $("authTitle").textContent = login ? "Willkommen zurück" : "Konto erstellen";
        $("authDescription").textContent = login ? "Melde dich an, um weiterzulernen." : "Erstelle dein persönliches Learnique-Konto.";
        submitBtn.textContent = login ? "Anmelden →" : "Konto erstellen →";
        $("switchText").textContent = login ? "Noch kein Konto?" : "Bereits ein Konto?";
        $("switchMode").textContent = login ? "Jetzt registrieren" : "Jetzt anmelden";
    }

    $("showLogin").addEventListener("click", () => setMode("login"));
    $("showRegister").addEventListener("click", () => setMode("register"));
    $("switchMode").addEventListener("click", () => setMode(mode === "login" ? "register" : "login"));
    togglePassword.addEventListener("click", () => {
        const isHidden = passwordInput.type === "password";
        passwordInput.type = isHidden ? "text" : "password";
        togglePassword.textContent = isHidden ? "Verbergen" : "Anzeigen";
    });

    authForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (busy) return;
        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        busy = true;
        submitBtn.disabled = true;
        submitBtn.textContent = "Bitte warten …";
        showMessage("");

        try {
            if (mode === "register") {
                if (!/^[A-Za-z0-9_]{3,24}$/.test(username)) {
                    showMessage("Verwende 3–24 Buchstaben, Zahlen oder Unterstriche.", "error");
                    return;
                }
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { username },
                        emailRedirectTo: window.location.origin + window.location.pathname
                    }
                });
                if (error) throw error;
                if (data.session) {
                    authForm.reset();
                } else {
                    showMessage("Falls die Registrierung möglich ist, erhältst du eine E-Mail zur Bestätigung. Überprüfe auch deinen Spam-Ordner.", "success");
                    passwordInput.value = "";
                }
            } else {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                authForm.reset();
            }
        } catch (error) {
            const details = String(error.message || "");
            let message = "Es ist ein Fehler aufgetreten. Bitte versuche es erneut.";
            if (details.includes("Invalid login credentials")) message = "E-Mail-Adresse oder Passwort ist falsch.";
            else if (details.includes("Email not confirmed")) message = "Bitte bestätige zuerst deine E-Mail-Adresse.";
            else if (error.status === 429) message = "Zu viele Versuche. Bitte warte etwas.";
            else if (/password/i.test(details)) message = "Dein Passwort erfüllt die Anforderungen nicht.";
            else if (/fetch|network/i.test(details)) message = "Keine Verbindung zu Supabase. Überprüfe deine Verbindung.";
            console.error("Authentication:", details);
            showMessage(message, "error");
        } finally {
            busy = false;
            submitBtn.disabled = false;
            submitBtn.textContent = mode === "register" ? "Konto erstellen →" : "Anmelden →";
        }
    });

    function showDashboard(user) {
        if (!user) return;
        if ($("authModal").open) $("authModal").close();
        $("landingPage").hidden = true;
        $("dashboard").hidden = false;
        $("displayUsername").textContent = user.user_metadata?.username || "Learnique-Nutzer";
        $("userEmail").textContent = user.email || "";
        passwordInput.value = "";
        onSession(user);
    }
    function showLandingPage() {
        $("dashboard").hidden = true;
        $("landingPage").hidden = false;
        $("displayUsername").textContent = "";
        $("userEmail").textContent = "";
        onSession(null);
    }
    $("logoutBtn").addEventListener("click", async () => {
        $("logoutBtn").disabled = true;
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            authForm.reset();
            setMode("login");
        } catch (error) {
            alert("Abmeldung fehlgeschlagen. Bitte versuche es erneut.");
        } finally {
            $("logoutBtn").disabled = false;
        }
    });

    setMode("register");
    submitBtn.disabled = false;
    supabase.auth.onAuthStateChange((event, session) => {
        if (session?.user) showDashboard(session.user);
        else showLandingPage();
    });
}
