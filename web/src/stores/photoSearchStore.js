import { create } from "zustand";

/** The photo being searched with. Kept in this tab only: a refresh forgets it. */
export const usePhotoSearchStore = create((set, get) => ({
  /** { url } while there is a photo */
  photo: null,
  dialogOpen: false,
  openDialog: () => set({ dialogOpen: true }),
  closeDialog: () => set({ dialogOpen: false }),
  setFile: (file) => {
    if (get().photo) URL.revokeObjectURL(get().photo.url);
    set({ photo: { url: URL.createObjectURL(file) }, dialogOpen: false });
  },
}));
