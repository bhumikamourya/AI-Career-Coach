import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getDashboardData, markProgress } from "../../services/api";

export const fetchDashboard = createAsyncThunk(
  "dashboard/fetchDashboard",
  async (_, thunkAPI) => {
    try {
      return (await getDashboardData()) || {};
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "Dashboard fetch failed"
      );
    }
  }
);

/*
 * Mark the selected roadmap activity, then fetch the canonical dashboard
 * snapshot from the backend. This avoids rendering stale progress values
 * from a partial mutation response.
 */
export const completeProgress = createAsyncThunk(
  "dashboard/completeProgress",
  async ({ topic, type }, thunkAPI) => {
    try {
      const mutation = await markProgress({ topic, type });
      const dashboard = await getDashboardData();

      return {
        dashboard: dashboard || {},
        message: mutation?.message || "Progress updated"
      };
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "Progress update failed"
      );
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    data: null,
    skillGap: {},
    roadmap: [],
    aiInsight: "",
    currentPhase: "",
    readinessScore: null,
    loading: false,
    updatingProgress: false,
    error: null
  },
  reducers: {
    setDashboardData: (state, action) => {
      const payload = action.payload || {};
      state.data = { ...(state.data || {}), ...payload };
      state.skillGap = payload.skillGap ?? state.skillGap;
      state.roadmap = payload.roadmap ?? state.roadmap;
      state.aiInsight = payload.aiInsight ?? state.aiInsight;
      state.currentPhase = payload.currentPhase ?? state.currentPhase;

      if (Object.prototype.hasOwnProperty.call(payload, "readinessScore")) {
        state.readinessScore = payload.readinessScore;
      }
    },
    setSkillGap: (state, action) => {
      state.skillGap = action.payload || {};
    },
    setRoadmap: (state, action) => {
      state.roadmap = action.payload || [];
    },
    setAIInsight: (state, action) => {
      state.aiInsight = action.payload || "";
    },
    setCurrentPhase: (state, action) => {
      state.currentPhase = action.payload || "";
    },
    setReadinessScore: (state, action) => {
      state.readinessScore = action.payload ?? null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.loading = false;
        const payload = action.payload || {};
        state.data = payload;
        state.skillGap = payload.skillGap || {};
        state.roadmap = payload.roadmap || [];
        state.aiInsight = payload.aiInsight || "";
        state.currentPhase = payload.currentPhase || "";
        state.readinessScore = payload.readinessScore ?? null;
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(completeProgress.pending, (state) => {
        state.updatingProgress = true;
        state.error = null;
      })
      .addCase(completeProgress.fulfilled, (state, action) => {
        state.updatingProgress = false;
        const payload = action.payload?.dashboard || {};

        // Replace the dashboard with the fresh backend snapshot.
        state.data = payload;
        state.skillGap = payload.skillGap || {};
        state.roadmap = payload.roadmap || [];
        state.aiInsight = payload.aiInsight || "";
        state.currentPhase = payload.currentPhase || "";
        state.readinessScore = payload.readinessScore ?? null;
      })
      .addCase(completeProgress.rejected, (state, action) => {
        state.updatingProgress = false;
        state.error = action.payload;
      });
  }
});

export const {
  setDashboardData,
  setSkillGap,
  setRoadmap,
  setAIInsight,
  setCurrentPhase,
  setReadinessScore
} = dashboardSlice.actions;

export default dashboardSlice.reducer;
