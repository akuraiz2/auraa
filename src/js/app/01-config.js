    // ==========================================================================
    // === SECTION 1: CONFIG & CONSTANTS ===
    // ==========================================================================
    // Firebase Config, API keys, Text constants, Colors, Default Lists.

    // --- FIREBASE INITIALIZATION ---
    const firebaseConfig = {
      apiKey: "AIzaSyBRZNbpkKptPdPC9hNijdAu50dW4Qsworw",
      authDomain: "aura-2323z.firebaseapp.com",
      projectId: "aura-2323z",
      databaseURL: "https://aura-2323z-default-rtdb.asia-southeast1.firebasedatabase.app",
      storageBucket: "aura-2323z.firebasestorage.app",
      messagingSenderId: "78379799478",
      appId: "1:78379799478:web:f3d22e4c44ffcc55416717",
    };

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    const isReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const TZ = "Asia/Phnom_Penh";
    const BREAK_MS = 30 * 60 * 1000;
    const DEFAULT_MAX_OBJECTS = 500;
    const MAX_COMMENT = 500;
    const DEFAULT_EMAIL = "";
    const LOCATION = "PNH";
    const DEFAULT_TASK_TYPE = "Review Skip";
    const FORM_URL =
      "https://docs.google.com/forms/d/e/1FAIpQLSfC8Ccqk4rsSiXhBV6sMcIVcAE8rROxLDgwhEIY8GGtroQuiw/viewform";
    const FRAMES = ["50 Frames", "100 Frames", "200 Frames"];
    const PROJECTS = [
      "alpine_sc3_full_scene_lane_3d_v4",
      "sc3_full_scene_lanes_3d_v4",
      "sc3_full_scene_lane_lidar_parallel_labeling",
      "alpine_sc3_full_scene_lane_3d_v4__sc3_full_scene_3d_v4@2.0.0",
      "alpine_sc3_full_scene_lane_3d_v4__sc3_full_scene_3d_100frames_v4@2.0.0",
      "sc3_full_scene_lanes_3d_v4__sc3_full_scene_lanes_3d_v4@2.0.0",
      "sc3_full_scene_lanes_3d_v4__sc3_full_scene_lanes_3d_100frames_v4@2.0.0",
      "sc3_full_scene_lanes_3d_v3__sc3_full_scene_lanes_3d_v3@2.0.0",
      "sc3_full_scene_lanes_3d_v3__sc3_full_scene_lanes_3d_100frames_v3@2.0.0",
      "full_scene_urban_labeling_v4__full_scene_urban_3d_100frames_v4@0.0.1",
      "full_scene_urban_labeling_v4__full_scene_urban_3d_v4@0.0.1",
      "sc3_full_scene_lanes_only__sc3_full_scene_lanes_v4@2.0.0",
      "sc3_full_scene_3d_only__sc3_full_scene_3d_v4@2.0.0",
      "sc3_full_scene_lanes_only__sc3_full_scene_lanes_100frames_v4@2.0.0",
      "sc3_full_scene_3d_only__sc3_full_scene_3d_100frames_v4@2.0.0",
      "sim_sc3_filtered_full_scene_3d_only_sc3_full_scene_3d_v4@2.0.0",
      "Relabel_Yaw_10.9",
      "sc3_full_scene_lanes_only_v3__sc3_full_scene_lanes_100frames_v3@2.0.0",
      "r2s_sc3_3d_labeling__sc3_full_scene_lanes_3d_v4@2.0.0",
      "sc3_full_scene_lanes_3d_v4__sc3_full_scene_lanes_3d_v4@2.1.0",
      "sc3_full_scene_3d_only__sc3_full_scene_3d_100frames_v4@2.1.0",
      "lppv2_pre_production_audit__sc3_full_scene_mapless_lanes_3d_v4_em4@1.1.2",
    ];
    const SKIP_REASONS = [
      "Not a freeway",
      "Camera Projection Issue",
      "Lidar point shifting vertically",
      "Lidar point shifting horizontally",
      "Lidar Points mismatch between sensors of gt_long_front and gt_long_rear",
      "Degraded Lidar Return",
      "Lidar points are rolling",
      "Camera Blurry Issue",
      "Presence of a crater",
      "3D Map Issue",
      "Distorted 3D Map",
      "This is Freeway (Urban Labeling)",
      "Others",
    ];
    const STORAGE_KEYS = {
      config: "sc3tf.config.v3",
      drafts: "sc3tf.drafts.v3",
      log: "sc3tf.log.v3",
      theme: "sc3tf.theme",
      palette: "sc3tf.palette",
      background: "sc3tf.background",
      templates: "sc3tf.templates.v3",
      density: "sc3tf.density",
      welcomed: "sc3tf.welcomed",
      emailDismissed: "sc3tf.emailDismissed",
      perf: "sc3tf.perf",
      perfAuto: "sc3tf.perf.auto",
      style: "sc3tf.style",
      glass: "sc3tf.glass",
      dashView: "sc3tf.dashView",
      dashFilter: "sc3tf.dashFilter",
      dashRange: "sc3tf.dashRange",
      dashPageSize: "sc3tf.dashPageSize",
      catalog: "sc3tf.catalog.v1",
    };
    const PALETTES = [
      "aurora",
      "ocean",
      "sage",
      "midnight",
      "peach",
      "mono",
      "rosewood",
      "forest",
      "cyberpunk",
      "slate",
      "lilac",
      "mocha",
      "terracotta",
      "nord",
      "azure",
      "indigo",
      "teal",
      "emerald",
      "amber",
      "violet",
      "ink",
      "navygold",
      "charmint",
      "graphorange",
      "steelcyan",
      "plumrose",
      "sandteal",
    ];
    const BACKGROUNDS = ["orbs", "points", "grid", "plasma"];
    const PALETTE_COLORS = {
      aurora: "#C9A27E",
      ocean: "#38BDF8",
      sage: "#86C99A",
      midnight: "#A78BFA",
      peach: "#FB923C",
      mono: "#EF4444",
      rosewood: "#E85A7A",
      forest: "#4ADE80",
      cyberpunk: "#FF3BA6",
      slate: "#90A5C4",
      lilac: "#C4A0E0",
      mocha: "#D4A574",
      terracotta: "#D96C4D",
      nord: "#88C0D0",
      azure: "#60A5FA",
      indigo: "#818CF8",
      teal: "#2DD4BF",
      emerald: "#34D399",
      amber: "#FBBF24",
      violet: "#A78BFA",
      ink: "#F5F5F5",
      navygold: "#E3B04B",
      charmint: "#3DDC97",
      graphorange: "#FF8A3D",
      steelcyan: "#22D3EE",
      plumrose: "#F472B6",
      sandteal: "#5EEAD4",
    };
    const DENSITIES = ["comfortable", "compact"];
    const PERF_LEVELS = ["auto", "full", "reduced", "off"];
    const DASH_VIEWS = ["table", "cards", "compact", "timeline"];

