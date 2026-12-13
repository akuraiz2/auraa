    // =====================================================================
    // PROFILE PHOTO REFRESH  (checks Google Drive "about" after each save)
    // =====================================================================
    async function refreshProfilePhoto(token) {
      try {
        if (!state.user || !state.user.email) return;
        const r = await fetch("https://www.googleapis.com/drive/v3/about?fields=user(photoLink)", { headers: { Authorization: "Bearer " + token } });
        if (!r.ok) return;
        const j = await r.json();
        const link = j && j.user && j.user.photoLink;
        if (!link || link === state.user.picture) return;
        state.user.picture = link;
        Store.set("sc3tf.session.v1", state.user);
        updateProfileUI(state.user);
        db.collection("users").doc(state.user.email.toLowerCase()).set({ picture: link }, { merge: true }).catch(console.warn);
      } catch (e) { console.warn("Photo refresh skipped:", e); }
    }
