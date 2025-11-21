// main.js
document.addEventListener("DOMContentLoaded", () => {
    // Pastikan Firebase Auth sudah terinisialisasi di HTML sebelum script ini berjalan
    if (typeof firebase === 'undefined' || typeof auth === 'undefined') {
        console.error("Firebase or Firebase Auth is not initialized. Check your HTML setup.");
        // Fallback or stop execution if Firebase is not ready
        // We will proceed with the existing local storage logic as a fallback for now
    }

    const signOutBtn = document.getElementById("signout-btn");

    // --- 1. Auth State Checking (Protect pages that require login) ---
    // Ganti logika cek session manual dengan onAuthStateChanged
    firebase.auth().onAuthStateChanged(user => {
        if (!user) {
            // User is not signed in. Redirect to login page.
            localStorage.removeItem("achievehubUser"); // Clean up local storage just in case
            window.location.href = "index.html";
            return;
        }

        // User is signed in. Update local storage for compatibility with other scripts.
        const userData = {
            uid: user.uid,
            email: user.email,
            name: user.displayName || user.email,
            photo: user.photoURL || "",
            // Add default values for compatibility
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

        // Optional: Show the logged-in user's email on dashboard (if an element exists)
        const userEmailDisplay = document.getElementById("user-email-display");
        if (userEmailDisplay) {
            userEmailDisplay.textContent = user.email;
        }
    });

    // --- 2. Sign Out ---
    if (signOutBtn) {
        signOutBtn.addEventListener("click", async () => {
            if (confirm("Are you sure you want to sign out?")) {
                try {
                    await firebase.auth().signOut();
                    // Redirect will be handled by onAuthStateChanged listener above
                } catch (error) {
                    console.error("Error signing out:", error);
                    alert("Failed to sign out. Please try again.");
                }
            }
        });
    }
});

// main.js
// Scholarship Data
const scholarships = [
  {
    title: "Global Excellence Scholarship",
    desc: "Full tuition coverage for undergraduate students in STEM fields.",
    amount: "$25,000/year",
  },
  {
    title: "Future Leaders Program",
    desc: "Merit-based scholarship for students with leadership potential.",
    amount: "$15,000/year",
  },
  {
    title: "Diversity & Inclusion Grant",
    desc: "Supporting underrepresented students pursuing higher education.",
    amount: "$10,000/year",
  },
  {
    title: "Research Innovation Award",
    desc: "For students pursuing research in technology and innovation.",
    amount: "$20,000/year",
  },
];

const trendingContainer = document.getElementById("trending-container");
scholarships.forEach((s) => {
  trendingContainer.innerHTML += `
        <div class="scholarship-card">
          <h3 class="card-title">${s.title}</h3>
          <p class="card-desc">${s.desc}</p>
          <div class="card-amount">
            <span class="amount">${s.amount}</span>
            <span class="ext-icon">↗</span>
          </div>
        </div>`;
});

// News Data
const news = [
  {
    tag: "2 hari lalu",
    title: "Pendaftaran Beasiswa Unggulan 2025 Resmi Dibuka",
    desc: "Kemendikbud kembali membuka Beasiswa Unggulan untuk jenjang S1–S3 dengan kuota lebih besar dari tahun sebelumnya.",
    link: "https://beasiswaunggulan.kemdikbud.go.id/"  // link resmi Beasiswa Unggulan :contentReference[oaicite:0]{index=0}
  },
  {
    tag: "5 hari lalu",
    title: "Program Beasiswa Garuda Tingkatkan Kuota Penerima",
    desc: "Beasiswa Garuda kini memberikan lebih banyak kesempatan bagi mahasiswa berprestasi di seluruh Indonesia.",
    link: "https://beasiswagaruda.kemdiktisaintek.go.id/"  // link resmi Beasiswa Garuda 
  },
  {
    tag: "1 minggu lalu",
    title: "LPDP S2 Umumkan Aturan Baru untuk Pendaftaran 2025",
    desc: " (LPDP) merilis panduan terbaru mengenai syarat, tahapan seleksi, dan dokumen penting untuk pelamar S2.",
    link: "https://lpdp.kemenkeu.go.id/en/beasiswa/unggulan-s2/"
  },
];


const newsContainer = document.getElementById("news-container");
news.forEach((n) => {
  newsContainer.innerHTML += `
        <div class="news-card">
          <span class="news-tag">${n.tag}</span>
          <h3>${n.title}</h3>
          <p>${n.desc}</p>
          <a href="${n.link}" class="read-more">Read More →</a>
        </div>`;
});

// Testimonials
const testimonials = [
  {
    text: '"Website paling lengkap untuk mencari beasiswa kuliah. Proses pendaftaran saya jadi jauh lebih mudah!"',
    author: "Siti Nurhaliza",
    role: "Lulusan Baru",
  },
  {
    text: '"AchieveHub membantu saya menemukan beasiswa pertama saya! Pencariannya cepat dan dapat diandalkan."',
    author: "Rizky Pratama",
    role: "Mahasiswa Teknik",
  },
  {
    text: '"Platform terbaik untuk berburu beasiswa. Sangat direkomendasikan untuk semua pelajar!"',
    author: "Aulia Rahman",
    role: "Penerima Beasiswa",
  },
];


let currentTestimonial = 0;
const dots = document.querySelectorAll(".dot");
const tText = document.getElementById("testimonial-text");
const tAuthor = document.getElementById("testimonial-author");
const tRole = document.getElementById("testimonial-role");

function updateTestimonial(index) {
  currentTestimonial = index;
  tText.textContent = testimonials[index].text;
  tAuthor.textContent = testimonials[index].author;
  tRole.textContent = testimonials[index].role;
  dots.forEach((d, i) => d.classList.toggle("active", i === index));
}

dots.forEach((dot) =>
  dot.addEventListener("click", () =>
    updateTestimonial(parseInt(dot.dataset.index))
  )
);
setInterval(
  () => updateTestimonial((currentTestimonial + 1) % testimonials.length),
  5000
);

// Counter Animation
const counters = document.querySelectorAll(".counter");
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const counter = entry.target;
        const target = +counter.dataset.target;
        const increment = target / 50;
        let current = 0;
        const updateCounter = () => {
          current += increment;
          if (current < target) {
            counter.textContent = Math.ceil(current) + "+";
            requestAnimationFrame(updateCounter);
          } else {
            counter.textContent = target + "+";
          }
        };
        updateCounter();
        observer.unobserve(counter);
      }
    });
  },
  { threshold: 0.5 }
);
counters.forEach((c) => observer.observe(c));