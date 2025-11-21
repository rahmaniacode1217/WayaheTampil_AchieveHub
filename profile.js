document.addEventListener("DOMContentLoaded", () => {
    // Pastikan Firebase Auth sudah terinisialisasi di HTML sebelum script ini berjalan
    if (typeof firebase === 'undefined' || typeof auth === 'undefined') {
        console.error("Firebase, Firebase Auth, or Firestore is not initialized. Check your HTML setup.");
        return;
    }

    // --- 1. Authentication Check (Using Firebase onAuthStateChanged) ---
    firebase.auth().onAuthStateChanged(async user => {
        if (!user) {
            // User is not signed in. Redirect to login page.
            localStorage.removeItem("achievehubUser");
            alert("No user logged in. Redirecting to login page.");
            window.location.href = "index.html";
            return;
        }

        // User is signed in - Load data from Firestore
        let profileData;

        try {
            // Initialize Firestore
            const db = firebase.firestore();
            const docRef = db.collection("users").doc(user.uid);
            const doc = await docRef.get();

            if (doc.exists) {
                profileData = doc.data();
                profileData.uid = user.uid;
                profileData.email = user.email;
            } else {
                // Create default profile in Firestore if doesn't exist
                profileData = {
                    uid: user.uid,
                    email: user.email,
                    name: user.displayName || user.email,
                    school: "-",
                    bio: "Pengguna AchieveHub.",
                    points: 0,
                    province: "-",
                    regency: "-",
                    skills: [],
                    achievements: [],
                    totalPoints: 0
                };
                await docRef.set(profileData);
            }
        } catch (error) {
            console.error("Error loading profile from Firestore:", error);
            alert("Failed to load profile data. Please try again.");
            return;
        }

        // Pastikan properti array/object ada (untuk menghindari error null)
        profileData.skills = profileData.skills || [];
        profileData.achievements = profileData.achievements || [];
        profileData.badges = profileData.badges || {};
        profileData.totalPoints = typeof profileData.totalPoints === 'number' ? profileData.totalPoints : 0;

        // --- 2. Element Caching ---
        const profileElements = {
            achievementForm: document.getElementById("achievement-form"),
            achievementName: document.getElementById("achievement-name"),
            achievementDate: document.getElementById("achievement-date"),
            achievementOrganizer: document.getElementById("achievement-organizer"),
            achievementPlacement: document.getElementById("achievement-placement"),
            achievementRank: document.getElementById("achievement-rank"),
            achievementLevel: document.getElementById("achievement-level"),
            achievementCertificate: document.getElementById("certificate-upload"),
            achievementDescription: document.getElementById("achievement-description"),

            avatarInitial: document.getElementById("avatar-initial"),
            profilePhoto: document.getElementById("profile-photo"),
            profileName: document.getElementById("profile-name"),
            profileSchool: document.getElementById("profile-school"),
            profileBio: document.getElementById("profile-bio"),

            editProfileModal: document.getElementById("edit-profile-modal"),
            editProfileForm: document.getElementById("edit-profile-form"),
            inputName: document.getElementById("edit-name-input"),
            inputSchool: document.getElementById("edit-school-input"),
            inputBio: document.getElementById("edit-bio-input"),
            btnEditProfile: document.getElementById("edit-profile-btn"),
            btnCancelEdit: document.getElementById("cancel-edit-btn"),

            progressFill: document.getElementById("progress-fill"),
            stepsText: document.getElementById("steps-text"),
            stepPhoto: document.getElementById("step-photo"),
            stepSchool: document.getElementById("step-school"),
            stepSkills: document.getElementById("step-skills"),
            stepBio: document.getElementById("step-bio"),
            stepAchievement: document.getElementById("step-achievement"),

            totalPoints: document.getElementById("total-points"),
            totalAchievements: document.getElementById("total-achievements"),
            totalCertificates: document.getElementById("total-certificates"),

            skillsList: document.getElementById("skills-list"),
            skillsSubtext: document.getElementById("skills-subtext"),
            btnAddSkill: document.getElementById("btn-add-skill"),

            rankingContent: document.getElementById("ranking-content"),

            timelineList: document.getElementById("timeline-list"),
            achievementCount: document.getElementById("achievement-count"),

            badgesList: document.getElementById("badges-list"),
            badgesProgress: document.getElementById("badges-progress"),

            signOutBtn: document.getElementById("signout-btn"),

            // Major Elements
            majorRoot: document.getElementById("major-recommendation-assistant"),
            majorTextarea: document.querySelector("#major-recommendation-assistant #achievements"),
            majorResults: document.querySelector("#major-recommendation-assistant #results"),
            majorBtn: document.querySelector("#major-recommendation-assistant #get-recommendation")
        };

        // Variables for convenience

        // --- 3. Core Functions ---

        // Utility: Escape HTML to prevent XSS
        function escapeHtml(text) {
            if (!text) return "";
            return String(text).replace(/[&<>"']/g, c => ({
                '&': "&amp;",
                '<': "&lt;",
                '>': "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[c]);
        }

        // Save profile data to Firestore
        async function saveToFirestore() {
            try {
                await db.collection("users").doc(user.uid).set(profileData, { merge: true });
                console.log("Profile saved to Firestore successfully");
            } catch (error) {
                console.error("Error saving to Firestore:", error);
                alert("Failed to save profile data. Please try again.");
            }
        }

        // Render Header
        function renderProfileHeader() {
            profileElements.profileName.textContent = profileData.name;
            profileElements.profileSchool.textContent = profileData.school && profileData.school !== "-" ? profileData.school : "No school specified";
            profileElements.profileBio.textContent = profileData.bio || "No bio yet. Click 'Edit Profile' to add one!";

            // Always show initial (no photo upload)
            profileElements.profilePhoto.style.display = "none";
            profileElements.avatarInitial.style.display = "flex";
            profileElements.avatarInitial.textContent = profileData.name ? profileData.name.charAt(0).toUpperCase() : "U";
        }

        // Handle Edit Profile Form Submission (REMOVED photo upload)
        if (profileElements.editProfileForm) {
            profileElements.editProfileForm.addEventListener("submit", async (e) => {
                e.preventDefault();

                const newName = profileElements.inputName.value.trim();
                const newSchool = profileElements.inputSchool.value.trim() || "-";
                const newBio = profileElements.inputBio.value.trim();

                // Update Firebase Auth Profile (for name only)
                try {
                    await user.updateProfile({
                        displayName: newName
                    });
                } catch (error) {
                    console.error("Error updating Firebase profile:", error);
                    alert("Failed to update profile name in Firebase.");
                    return;
                }

                // Update Local Profile Data
                profileData.name = newName;
                profileData.school = newSchool;
                profileData.bio = newBio;

                await saveToFirestore();
                renderAll();
                profileElements.editProfileModal.style.display = "none";
                alert("Profile updated successfully!");
            });
        }

        // Compute Completion
        function computeCompletion() {
            let completed = 0;
            const skills = profileData.skills;
            const achievements = profileData.achievements;

            // Profile photo is always completed (initial)
            completed++;
            profileElements.stepPhoto.checked = true;

            if (profileData.school?.trim() && profileData.school !== "-") completed++;
            profileElements.stepSchool.checked = (!!profileData.school?.trim() && profileData.school !== "-");

            if (skills.length > 0) completed++;
            profileElements.stepSkills.checked = skills.length > 0;

            if (profileData.bio?.trim()) completed++;
            profileElements.stepBio.checked = !!profileData.bio?.trim();

            if (achievements.length > 0) completed++;
            profileElements.stepAchievement.checked = achievements.length > 0;

            return completed;
        }

        function renderProfileCompletion() {
            const totalSteps = 5;
            const completed = computeCompletion();
            const percentage = Math.round((completed / totalSteps) * 100);
            profileElements.progressFill.style.width = percentage + "%";
            profileElements.progressFill.setAttribute("aria-valuenow", percentage);
            profileElements.stepsText.textContent = `${completed} of ${totalSteps} steps completed`;
        }

        // Function to recalculate total points from all achievements\n        function recalculateTotalPoints() {\n            profileData.totalPoints = profileData.achievements.reduce((sum, achievement) => {\n                const level = achievement.level || 0;\n                const rank = achievement.rank || 0;\n                return sum + level + rank;\n            }, 0);\n        }\n\n        // Render Badges
        function renderBadges() {
            const achievements = profileData.achievements || [];
            const skills = profileData.skills || [];
            const currentPoints = achievements.reduce((sum, item) => sum + (item.level || 0) + (item.rank || 0), 0);

            const badgeDefinitions = [
                {
                    id: "first_achievement",
                    name: "First Step",
                    desc: "Record your first achievement",
                    icon: "🌱",
                    condition: () => achievements.length >= 1
                },
                {
                    id: "five_achievements",
                    name: "Rising Star",
                    desc: "Record 5 or more achievements",
                    icon: "🚀",
                    condition: () => achievements.length >= 5
                },
                {
                    id: "ten_achievements",
                    name: "Champion",
                    desc: "Record 10 or more achievements",
                    icon: "👑",
                    condition: () => achievements.length >= 10
                },
                {
                    id: "skill_master",
                    name: "Skill Master",
                    desc: "Add 5 different skills",
                    icon: "🛠️",
                    condition: () => skills.length >= 5
                },
                {
                    id: "high_scorer",
                    name: "Elite Scorer",
                    desc: "Reach 300 Total Points",
                    icon: "💎",
                    condition: () => currentPoints >= 300
                },
                {
                    id: "profile_complete",
                    name: "Profile Complete",
                    desc: "Complete all 5 profile setup steps",
                    icon: "✅",
                    condition: () => computeCompletion() === 5
                }
            ];

            profileElements.badgesList.innerHTML = "";
            let earnedCount = 0;

            badgeDefinitions.forEach(badge => {
                const earned = badge.condition();
                if (earned) earnedCount++;

                const div = document.createElement("div");
                div.className = "badge-item";
                div.style.opacity = earned ? "1" : "0.4";
                div.style.filter = earned ? "none" : "grayscale(100%)";
                div.style.cursor = "help";

                const icon = document.createElement("span");
                icon.className = "badge-icon";
                icon.textContent = badge.icon;

                const name = document.createElement("span");
                name.className = "badge-name";
                name.textContent = badge.name;

                const desc = document.createElement("span");
                desc.className = "badge-desc";
                desc.textContent = badge.desc;

                div.appendChild(icon);
                div.appendChild(name);
                div.appendChild(desc);

                profileElements.badgesList.appendChild(div);
            });

            const totalBadges = badgeDefinitions.length;
            const progress = Math.round((earnedCount / totalBadges) * 100);
            profileElements.badgesProgress.textContent = `${earnedCount}/${totalBadges} Badges Earned (${progress}%)`;
        }

        // Render Stats
        function renderStats() {
            profileElements.totalPoints.textContent = profileData.totalPoints;
            profileElements.totalAchievements.textContent = profileData.achievements.length;
            profileElements.totalCertificates.textContent = profileData.achievements.filter(a => a.certificate).length;
        }

        // Render Skills
        function renderSkills() {
            profileElements.skillsList.innerHTML = "";
            if (profileData.skills.length === 0) {
                profileElements.skillsSubtext.style.display = "block";
            } else {
                profileElements.skillsSubtext.style.display = "none";
                profileData.skills.forEach((skill, index) => {
                    const li = document.createElement("li");
                    li.className = "skill-item";
                    li.innerHTML = `
                        <span>${escapeHtml(skill)}</span>
                        <button class="remove-skill-btn" data-index="${index}">×</button>
                    `;
                    profileElements.skillsList.appendChild(li);
                });
            }
        }

        // Render Timeline
        function renderTimeline() {
            profileElements.timelineList.innerHTML = "";
            profileData.achievements
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .forEach((achievement, index) => {
                    const li = document.createElement("li");
                    li.className = "timeline-item";
                    li.innerHTML = `
                        <div class="timeline-dot"></div>
                        <div class="timeline-content">
                            <div class="timeline-header">
                                <h4>${escapeHtml(achievement.name)}</h4>
                                <button class="delete-achievement-btn" data-index="${index}">Delete</button>
                            </div>
                            <p class="timeline-meta">
                                <span>${escapeHtml(achievement.organizer)}</span> | 
                                <span>${escapeHtml(achievement.placement)}</span> | 
                                <span>Level: ${escapeHtml(achievement.level)}</span> | <span>Rank: ${escapeHtml(achievement.rank)}</span> | 
                                <span>${new Date(achievement.date).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                            </p>
                            <p class="timeline-description">${escapeHtml(achievement.description)}</p>
                            ${achievement.certificate ? `<a href="${achievement.certificate}" target="_blank" class="certificate-link">View Certificate</a>` : ''}
                        </div>
                    `;
                    profileElements.timelineList.appendChild(li);
                });

            profileElements.achievementCount.textContent = profileData.achievements.length;
        }

        // Render Ranking (Firestore-based)
        async function renderRanking() {
            profileElements.rankingContent.innerHTML = "<p>Loading rankings...</p>";

            try {
                // Global ranking query: Order by totalPoints descending, limit to top 10
                const query = db.collection("users")
                    .orderBy("totalPoints", "desc")
                    .limit(10);
                const title = "Top 10 Ranking Provinsi";

                const snapshot = await query.get();

                if (snapshot.empty) {
                    profileElements.rankingContent.innerHTML = `<p>${title}</p><p>No ranking data available yet.</p>`;
                    return;
                }

                let rankingHTML = `<h3>${title}</h3><ol class="ranking-list">`;
                let currentUserRank = -1;
                let rank = 1;

                snapshot.forEach(doc => {
                    const userData = doc.data();
                    const isCurrentUser = doc.id === user.uid;
                    if (isCurrentUser) currentUserRank = rank;

                    rankingHTML += `
                        <li class="${isCurrentUser ? 'current-user' : ''}">
                            <span class="rank-number">${rank}</span>
                            <span class="user-info"><strong>${escapeHtml(userData.name || 'Unknown')}</strong></span>
                            <span class="points-info">${userData.totalPoints || 0} pts</span>
                        </li>
                    `;
                    rank++;
                });

                rankingHTML += '</ol>';

                if (currentUserRank === -1) {
                    rankingHTML += '<p style="margin-top: 1rem; color: var(--blue-dark);">Your ranking: Not in top 10</p>';
                } else {
                    rankingHTML += `<p style="margin-top: 1rem; color: var(--blue-darker); font-weight: 600;">Your ranking: #${currentUserRank}</p>`;
                }

                profileElements.rankingContent.innerHTML = rankingHTML;

            } catch (error) {
                console.error("Error fetching rankings:", error);
                profileElements.rankingContent.innerHTML = `<p style="color: red;">Error loading rankings: ${error.message}</p>`;
            }
        }

        // Initial Render
        async function renderAll() {
            renderProfileHeader();
            renderProfileCompletion();
            renderStats();
            renderSkills();
            renderTimeline();
            renderBadges();
            await renderRanking();
        }

        // --- 4. Event Listeners ---

        // Sign Out
        if (profileElements.signOutBtn) {
            profileElements.signOutBtn.addEventListener("click", async () => {
                if (confirm("Are you sure you want to sign out?")) {
                    try {
                        await firebase.auth().signOut();
                    } catch (error) {
                        console.error("Error signing out:", error);
                        alert("Failed to sign out. Please try again.");
                    }
                }
            });
        }

        // Edit Profile Modal Logic
        if (profileElements.btnEditProfile) {
            profileElements.btnEditProfile.addEventListener("click", () => {
                profileElements.inputName.value = profileData.name;
                profileElements.inputSchool.value = profileData.school === "-" ? "" : profileData.school;
                profileElements.inputBio.value = profileData.bio;
                profileElements.editProfileModal.style.display = "block";
            });
        }

        if (profileElements.btnCancelEdit) {
            profileElements.btnCancelEdit.addEventListener("click", () => {
                profileElements.editProfileModal.style.display = "none";
            });
        }

        // Add Skill Logic
        if (profileElements.btnAddSkill) {
            profileElements.btnAddSkill.addEventListener("click", async () => {
                const skillInput = document.getElementById("skill-input");
                const newSkill = skillInput.value.trim();
                if (newSkill && !profileData.skills.includes(newSkill)) {
                    profileData.skills.push(newSkill);
                    await saveToFirestore();
                    renderAll();
                    skillInput.value = "";
                }
            });
        }

        // Remove Skill Logic
        profileElements.skillsList.addEventListener("click", async (e) => {
            if (e.target.classList.contains("remove-skill-btn")) {
                const index = parseInt(e.target.dataset.index);
                profileData.skills.splice(index, 1);
                await saveToFirestore();
                renderAll();
            }
        });

        // Add Achievement Logic
        if (profileElements.achievementForm) {
            profileElements.achievementForm.addEventListener("submit", async (e) => {
                e.preventDefault();

                const achievement = {
                    id: Date.now(),
                    name: profileElements.achievementName.value.trim(),
                    date: profileElements.achievementDate.value,
                    organizer: profileElements.achievementOrganizer.value.trim(),
                    placement: profileElements.achievementPlacement.value.trim(),
                    level: parseInt(profileElements.achievementLevel.value) || 0, rank: parseInt(profileElements.achievementRank.value) || 0,
                    certificate: profileElements.achievementCertificate.value.trim(),
                    description: profileElements.achievementDescription.value.trim()
                };

                if (!achievement.name || !achievement.date) {
                    alert("Achievement name and date are required.");
                    return;
                }

                profileData.achievements.push(achievement);
                profileData.totalPoints += achievement.level + achievement.rank;

                await saveToFirestore();
                renderAll();
                profileElements.achievementForm.reset();
                alert("Achievement added successfully!");
            });
        }

        // Delete Achievement Logic
        profileElements.timelineList.addEventListener("click", async (e) => {
            if (e.target.classList.contains("delete-achievement-btn")) {
                const index = parseInt(e.target.dataset.index);
                const achievement = profileData.achievements[index];

                if (confirm(`Are you sure you want to delete the achievement: "${achievement.name}"?`)) {
                    profileData.totalPoints -= achievement.level + achievement.rank;
                    profileData.achievements.splice(index, 1);
                    await saveToFirestore();
                    renderAll();
                }
            }
        });

        // Get Recommendation Logic
        if (profileElements.majorBtn) {
            profileElements.majorBtn.addEventListener("click", () => {
                const achievementsText = profileElements.majorTextarea.value.trim();
                const resultsDiv = profileElements.majorResults;

                resultsDiv.innerHTML = "<p>Analyzing achievements and generating recommendations...</p>";

                fetch('major.json')
                    .then(response => {
                        if (!response.ok) {
                            throw new Error(`HTTP error! status: ${response.status}`);
                        }
                        return response.json();
                    })
                    .then(majors => {
                        const lowerCaseAchievements = achievementsText.toLowerCase();
                        const recommendedMajors = majors.filter(major => {
                            return major.keywords.some(keyword => lowerCaseAchievements.includes(keyword.toLowerCase()));
                        });

                        let majorListHTML = '<h3>Recommended Majors:</h3>';

                        if (recommendedMajors.length > 0) {
                            majorListHTML += '<ol>';
                            recommendedMajors.forEach(major => {
                                majorListHTML += `<li><strong>${major.major}</strong> (${major.category}): ${major.description} <a href="${major.link}" target="_blank">[Link]</a></li>`;
                            });
                            majorListHTML += '</ol>';
                        } else {
                            majorListHTML += '<p>No specific major recommendation found based on your keywords. Showing all available majors:</p>';
                            majorListHTML += '<h3>Available Majors from major.json:</h3><ol>';
                            majors.forEach(major => {
                                majorListHTML += `<li><strong>${major.major}</strong> (${major.category}): ${major.description} <a href="${major.link}" target="_blank">[Link]</a></li>`;
                            });
                            majorListHTML += '</ol>';
                        }

                        resultsDiv.innerHTML = majorListHTML;
                    })
                    .catch(error => {
                        console.error('Error fetching major.json:', error);
                        resultsDiv.innerHTML = `<p style='color: red;'>Error loading recommendations: ${error.message}. Please ensure 'major.json' is in the correct location.</p>`;
                    });
            });
        }

        // Removed Ranking Tab Switching as it's now a single global ranking.
        // The ranking will be displayed by default when renderAll() is called.

        // --- 5. Initial Call ---\n        recalculateTotalPoints();
        renderAll();
    });
});