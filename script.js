document.addEventListener("DOMContentLoaded", () => {
    // Pastikan Firebase Auth sudah terinisialisasi di HTML sebelum script ini berjalan
    if (typeof firebase === 'undefined' || typeof auth === 'undefined') {
        console.error("Firebase or Firebase Auth is not initialized. Check your HTML setup.");
        // Fallback or stop execution if Firebase is not ready
        return;
    }

    // --- DOM Elements ---
    const signInForm = document.getElementById("sign-in-form");
    const signUpForm = document.getElementById("sign-up-form");
    const showSignUpLink = document.getElementById("show-sign-up");
    const showSignInLink = document.getElementById("show-sign-in");

    // --- 1. Cek Session (Auto Redirect) ---
    // Ganti logika cek session manual dengan onAuthStateChanged
    // onAuthStateChanged akan dipanggil saat inisialisasi dan setiap perubahan status
    firebase.auth().onAuthStateChanged(user => {
        // Jika user sudah login, jangan biarkan mereka akses halaman login lagi
        if (user) {
            // Kita simpan data user ke localStorage agar sinkron dengan profile.js
            // Data yang disimpan harus minimal sama dengan struktur yang diharapkan profile.js
            const userData = {
                uid: user.uid,
                email: user.email,
                name: user.displayName || user.email, // Gunakan displayName jika ada, atau email
                photo: user.photoURL || "",
                // Tambahkan default values agar profile.js tidak error
                school: "-",
                bio: "Pengguna AchieveHub.",
                points: 0,
                achievements: 0,
                certificates: 0,
                skills: [],
                district: "-",
                province: "-"
            };
            localStorage.setItem("achievehubUser", JSON.stringify(userData));
            window.location.href = "profile.html";
        }
        // Jika tidak ada user, biarkan script berjalan (tampil form login)
    });

    // --- 2. Utility Functions ---

    // Pindah antar form (Sign In <-> Sign Up)
    function switchForm(showForm, hideForm) {
        hideForm.classList.remove("active");
        showForm.classList.add("active");
        hideForm.reset();
    }

    // Fungsi untuk menampilkan error Firebase
    function displayFirebaseError(errorCode) {
        let message = "Terjadi kesalahan. Silakan coba lagi.";
        switch (errorCode) {
            case 'auth/email-already-in-use':
                message = "Email ini sudah terdaftar. Silakan Sign In.";
                break;
            case 'auth/invalid-email':
                message = "Format email tidak valid.";
                break;
            case 'auth/weak-password':
                message = "Password terlalu lemah. Minimal 6 karakter.";
                break;
            case 'auth/user-not-found':
            case 'auth/wrong-password':
                message = "Email atau password salah.";
                break;
            case 'auth/too-many-requests':
                message = "Terlalu banyak percobaan login gagal. Coba lagi nanti.";
                break;
            default:
                console.error("Firebase Error:", errorCode);
                message = `Terjadi kesalahan: ${errorCode}`;
        }
        alert(message);
    }

    // --- 3. Event Listeners (Switch Form) ---
    if (showSignUpLink) {
        showSignUpLink.addEventListener("click", (e) => {
            e.preventDefault();
            switchForm(signUpForm, signInForm);
        });
    }

    if (showSignInLink) {
        showSignInLink.addEventListener("click", (e) => {
            e.preventDefault();
            switchForm(signInForm, signUpForm);
        });
    }

    // --- 4. LOGIKA SIGN UP (Menggunakan Firebase) ---
    if (signUpForm) {
        signUpForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const fullname = signUpForm.fullname.value.trim();
            const regency = document.getElementById("signup-regency").value.trim();
            const province = document.getElementById("signup-province").value.trim();
            const email = signUpForm.email.value.trim().toLowerCase();
            const password = signUpForm.password.value;

            // Validasi sederhana
            if (!fullname || !email || !password) {
                alert("Harap isi semua kolom yang wajib diisi.");
                return;
            }

            try {
                // 1. Buat user baru dengan Firebase
                const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
                const user = userCredential.user;

                // 2. Update profile (optional, untuk menyimpan nama)
                await user.updateProfile({
                    displayName: fullname
                });

                // 3. Simpan data tambahan (regency, province, totalPoints) ke Firestore
                // Inisialisasi Firestore (perlu ditambahkan di HTML, diasumsikan sudah ada di profile.html)
                const db = firebase.firestore();

                await db.collection("users").doc(user.uid).set({
                    name: fullname,
                    province: province,
                    regency: regency,
                    totalPoints: 0, // Initial points for ranking
                    // Tambahkan field lain yang mungkin dibutuhkan profile.js
                    school: "-",
                    bio: "Pengguna AchieveHub.",
                    skills: [],
                    achievements: [],
                    badges: {}
                }, { merge: true });

                alert("Akun berhasil dibuat! Silakan masuk (Sign In).");
                switchForm(signInForm, signUpForm);

            } catch (error) {
                displayFirebaseError(error.code);
            }
        });
    }

    // --- 5. LOGIKA SIGN IN (Menggunakan Firebase) ---
    if (signInForm) {
        signInForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = signInForm.email.value.trim().toLowerCase();
            const password = signInForm.password.value;

            if (!email || !password) {
                alert("Harap isi email dan password.");
                return;
            }

            try {
                // 1. Log in user dengan Firebase
                const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
                const user = userCredential.user;

                // 2. Redirect akan ditangani oleh onAuthStateChanged di atas.
                // onAuthStateChanged akan menyimpan data ke localStorage dan redirect ke profile.html

            } catch (error) {
                displayFirebaseError(error.code);
            }
        });
    }
});