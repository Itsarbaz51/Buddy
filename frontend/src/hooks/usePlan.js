"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import apiClient from "@/lib/apiClient";

// ============================================
// QUERY KEYS
// ============================================

export const PLAN_QUERY_KEYS = {
  all: ["plans"],

  activePlans: () => ["plans", "active"],

  detail: (id) => ["plans", "detail", id],

  adminPlans: (params) => [
    "plans",
    "admin",
    "all",
    params,
  ],

  adminDetail: (id) => [
    "plans",
    "admin",
    "detail",
    id,
  ],
};

// ============================================
// BUILD QUERY STRING
// ============================================

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      searchParams.append(key, String(value));
    }
  });

  const queryString = searchParams.toString();

  return queryString ? `?${queryString}` : "";
};

// ============================================
// PUBLIC PLAN APIs
// ============================================

// Get all active plans

const getActivePlans = async (gender) => {
  const { data } = await apiClient.get("/plans", {
    params: gender ? { gender } : undefined,
  });

  return data;
};

// Get single active plan

const getPlanById = async (id) => {
  const { data } = await apiClient.get(
    `/plans/${id}`
  );

  return data;
};

// ============================================
// ADMIN PLAN APIs
// ============================================

// Create plan

const createPlan = async (payload) => {
  const { data } = await apiClient.post(
    "/plans/admin",
    payload
  );

  return data;
};

// Get all plans

const getAdminPlans = async (params = {}) => {
  const queryString = buildQueryString(params);

  const { data } = await apiClient.get(
    `/plans/admin/all${queryString}`
  );

  return data;
};

// Get single plan details

const getAdminPlanById = async (id) => {
  const { data } = await apiClient.get(
    `/plans/admin/${id}`
  );

  return data;
};

// Update plan

const updatePlan = async ({ id, ...payload }) => {
  const { data } = await apiClient.patch(
    `/plans/admin/${id}`,
    payload
  );

  return data;
};

// Activate or deactivate plan

const updatePlanStatus = async ({
  id,
  isActive,
}) => {
  const { data } = await apiClient.patch(
    `/plans/admin/${id}/status`,
    {
      isActive,
    }
  );

  return data;
};

// Delete plan

const deletePlan = async (id) => {
  const { data } = await apiClient.delete(
    `/plans/admin/${id}`
  );

  return data;
};

// ============================================
// PUBLIC PLAN HOOKS
// ============================================

// Get all active plans

export const useActivePlans = (options = {}) => {
  const { gender, ...queryOptions } = options;
  return useQuery({
    queryKey: [...PLAN_QUERY_KEYS.activePlans(), gender],

    queryFn: () => getActivePlans(gender),

    staleTime: 60 * 1000,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    ...queryOptions,
  });
};

// Get single active plan

export const usePlanById = (
  id,
  options = {}
) => {
  return useQuery({
    queryKey: PLAN_QUERY_KEYS.detail(id),

    queryFn: () => getPlanById(id),

    staleTime: 60 * 1000,

    refetchOnWindowFocus: true,

    ...options,

    enabled: Boolean(id) && options.enabled !== false,
  });
};

// ============================================
// ADMIN QUERY HOOKS
// ============================================

// Get all plans with pagination and filters

export const useAdminPlans = (
  params = {},
  options = {}
) => {
  return useQuery({
    queryKey: PLAN_QUERY_KEYS.adminPlans(params),

    queryFn: () => getAdminPlans(params),

    staleTime: 30 * 1000,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    ...options,
  });
};

// Get single admin plan

export const useAdminPlanById = (
  id,
  options = {}
) => {
  return useQuery({
    queryKey: PLAN_QUERY_KEYS.adminDetail(id),

    queryFn: () => getAdminPlanById(id),

    staleTime: 30 * 1000,

    refetchOnWindowFocus: true,

    ...options,

    enabled: Boolean(id) && options.enabled !== false,
  });
};

// ============================================
// CREATE PLAN MUTATION
// ============================================

export const useCreatePlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPlan,

    retry: false,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
      });
    },
  });
};

// ============================================
// UPDATE PLAN MUTATION
// ============================================

export const useUpdatePlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePlan,

    retry: false,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
      });
    },
  });
};

// ============================================
// UPDATE PLAN STATUS MUTATION
// ============================================

export const useUpdatePlanStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePlanStatus,

    retry: false,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
      });
    },
  });
};

// ============================================
// DELETE PLAN MUTATION
// ============================================

export const useDeletePlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePlan,

    retry: false,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
      });
    },
  });
};

export const useSubscriptionSetting = () => {
  return useQuery({
    queryKey: ["subscription-setting"],
    queryFn: async () => {
      const { data } = await apiClient.get(
        "/plans/admin/subscription-setting"
      );
      return data;
    },
  });
};

export const useUpdateSubscriptionSetting = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (required) => {
      const { data } = await apiClient.patch(
        "/plans/admin/subscription-setting",
        { required }
      );
      return data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["subscription-setting"],
      }),
  });
};