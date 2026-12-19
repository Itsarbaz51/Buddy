
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { apiClient } from "@/lib/apiClient";

// ============================================
// QUERY KEYS
// ============================================

export const COMPANION_QUERY_KEYS = {
  all: ["companions"],

  filters: () => [...COMPANION_QUERY_KEYS.all, "filters"],

  publicList: (params) => [
    ...COMPANION_QUERY_KEYS.all,
    "public",
    params,
  ],

  publicDetail: (id) => [
    ...COMPANION_QUERY_KEYS.all,
    "public-detail",
    id,
  ],

  myProfile: () => [
    ...COMPANION_QUERY_KEYS.all,
    "my-profile",
  ],

  adminList: (params) => [
    ...COMPANION_QUERY_KEYS.all,
    "admin",
    params,
  ],

  adminDetail: (id) => [
    ...COMPANION_QUERY_KEYS.all,
    "admin-detail",
    id,
  ],
};

// ============================================
// API ENDPOINTS
// ============================================

export const COMPANION_ENDPOINTS = {
  base: "/companions",

  filters: "/companions/filters",

  publicList: "/companions",

  publicDetail: (id) => `/companions/${id}`,

  createProfile: "/companions/profile",

  myProfile: "/companions/my-profile",

  updateProfile: "/companions/my-profile",

  submitProfile: "/companions/submit",

  uploadImages: "/companions/upload-images",

  adminList: "/companions/admin/all",

  adminDetail: (id) => `/companions/admin/${id}`,

  updateStatus: (id) => `/companions/admin/${id}/status`,
};

// ============================================
// CUSTOMER APIs
// ============================================

// Get My Companion Profile
export const useMyCompanionProfile = (options = {}) => {
  return useQuery({
    queryKey: COMPANION_QUERY_KEYS.myProfile(),

    queryFn: async () => {
      const { data } = await apiClient.get(
        COMPANION_ENDPOINTS.myProfile
      );

      return data;
    },

    retry: false,
    ...options,
  });
};

// Create Companion Profile
export const useCreateCompanionProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post(
        COMPANION_ENDPOINTS.createProfile,
        payload
      );

      return data;
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.myProfile(),
        }),

        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.all,
        }),
      ]);
    },
  });
};

// Update Companion Profile
export const useUpdateCompanionProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.put(
        COMPANION_ENDPOINTS.updateProfile,
        payload
      );

      return data;
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.myProfile(),
        }),

        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.all,
        }),
      ]);
    },
  });
};

// Submit Companion Profile for Admin Approval
export const useSubmitCompanionProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(
        COMPANION_ENDPOINTS.submitProfile
      );

      return data;
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.myProfile(),
        }),

        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.all,
        }),
      ]);
    },
  });
};

// ============================================
// IMAGEKIT IMAGE UPLOAD
// ============================================


export const useUploadCompanionImages = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (files) => {
      if (!Array.isArray(files) || files.length === 0) {
        throw new Error("Please select at least one image.");
      }

      const formData = new FormData();

      files.forEach((file) => {
        formData.append("images", file);
      });

      const { data } = await apiClient.post(
        COMPANION_ENDPOINTS.uploadImages,
        formData
      );

      return data;
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.myProfile(),
        }),

        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.all,
        }),
      ]);
    },
  });
};


// ============================================
// PUBLIC APIs
// ============================================

// Get Public Companion Filters
export const usePublicCompanionFilters = (options = {}) => {
  return useQuery({
    queryKey: COMPANION_QUERY_KEYS.filters(),

    queryFn: async () => {
      const { data } = await apiClient.get(
        COMPANION_ENDPOINTS.filters
      );

      return data;
    },

    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

// Get Public Companions
export const usePublicCompanions = (params = {}, options = {}) => {
  return useQuery({
    queryKey: COMPANION_QUERY_KEYS.publicList(params),

    queryFn: async () => {
      const { data } = await apiClient.get(
        COMPANION_ENDPOINTS.publicList,
        { params }
      );

      return data;
    },

    staleTime: 60 * 1000,
    ...options,
  });
};

// Get Public Companion Details
export const usePublicCompanionById = (id, options = {}) => {
  return useQuery({
    queryKey: COMPANION_QUERY_KEYS.publicDetail(id),

    queryFn: async () => {
      const { data } = await apiClient.get(
        COMPANION_ENDPOINTS.publicDetail(id)
      );

      return data;
    },

    enabled: Boolean(id && id !== "undefined" && id !== "null"),
    staleTime: 60 * 1000,
    ...options,
  });
};

// ============================================
// ADMIN APIs
// ============================================

// Get All Companion Profiles
export const useAdminCompanionProfiles = (
  params = {},
  options = {}
) => {
  return useQuery({
    queryKey: COMPANION_QUERY_KEYS.adminList(params),

    queryFn: async () => {
      const { data } = await apiClient.get(
        COMPANION_ENDPOINTS.adminList,
        { params }
      );

      return data;
    },

    staleTime: 60 * 1000,
    ...options,
  });
};

// Get Companion Profile by ID (Admin)
export const useAdminCompanionProfileById = (id, options = {}) => {
  return useQuery({
    queryKey: COMPANION_QUERY_KEYS.adminDetail(id),

    queryFn: async () => {
      const { data } = await apiClient.get(
        COMPANION_ENDPOINTS.adminDetail(id)
      );

      return data;
    },

    enabled: Boolean(id),
    ...options,
  });
};

// Update Companion Profile Status (Admin)
export const useUpdateCompanionProfileStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }) => {
      const { data } = await apiClient.patch(
        COMPANION_ENDPOINTS.updateStatus(id),
        payload
      );

      return data;
    },

    onSuccess: async (data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.adminList(),
        }),

        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.adminDetail(
            variables.id
          ),
        }),

        queryClient.invalidateQueries({
          queryKey: COMPANION_QUERY_KEYS.all,
        }),
      ]);
    },
  });
};
