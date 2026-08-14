import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  queuePanelOpen: boolean;
  searchOpen: boolean;
  notificationsOpen: boolean;
}

const initialState: UIState = {
  sidebarOpen: true,
  mobileSidebarOpen: false,
  queuePanelOpen: false,
  searchOpen: false,
  notificationsOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    toggleMobileSidebar: (state) => {
      state.mobileSidebarOpen = !state.mobileSidebarOpen;
    },
    closeMobileSidebar: (state) => {
      state.mobileSidebarOpen = false;
    },
    toggleQueuePanel: (state) => {
      state.queuePanelOpen = !state.queuePanelOpen;
    },
    toggleSearch: (state) => {
      state.searchOpen = !state.searchOpen;
    },
    closeSearch: (state) => {
      state.searchOpen = false;
    },
    toggleNotifications: (state) => {
      state.notificationsOpen = !state.notificationsOpen;
    },
  },
});

export const {
  toggleSidebar,
  toggleMobileSidebar,
  closeMobileSidebar,
  toggleQueuePanel,
  toggleSearch,
  closeSearch,
  toggleNotifications,
} = uiSlice.actions;

export default uiSlice.reducer;
