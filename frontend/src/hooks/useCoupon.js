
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

export const COUPON_QUERY_KEYS = {
  all: ["coupons"],

  adminCoupons: (params) => [
    "coupons",
    "admin",
    "all",
    params,
  ],

  adminDetail: (id) => [
    "coupons",
    "admin",
    "detail",
    id,
  ],

  available: (planId) => [
    "coupons",
    "available",
    planId,
  ],

  usages: (id, params) => [
    "coupons",
    "admin",
    "usages",
    id,
    params,
  ],
};

// ============================================
// CONFIGURATION
// ============================================

const COUPON_REFRESH_INTERVAL = 30000;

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
// SUPER ADMIN COUPON APIs
// ============================================

// Create coupon

const createCoupon = async (payload) => {
  const { data } = await apiClient.post(
    "/coupons/admin",
    payload
  );

  return data;
};

// Get all coupons

const getAdminCoupons = async (params = {}) => {
  const queryString = buildQueryString(params);

  const { data } = await apiClient.get(
    `/coupons/admin/all${queryString}`
  );

  return data;
};

// Get coupon by ID

const getAdminCouponById = async (id) => {
  const { data } = await apiClient.get(
    `/coupons/admin/${id}`
  );

  return data;
};

// Update coupon

const updateCoupon = async ({ id, payload }) => {
  const { data } = await apiClient.patch(
    `/coupons/admin/${id}`,
    payload
  );

  return data;
};

// Activate or deactivate coupon

const updateCouponStatus = async ({
  id,
  isActive,
}) => {
  const { data } = await apiClient.patch(
    `/coupons/admin/${id}/status`,
    {
      isActive,
    }
  );

  return data;
};

// Delete coupon

const deleteCoupon = async (id) => {
  const { data } = await apiClient.delete(
    `/coupons/admin/${id}`
  );

  return data;
};

// Get coupon usage history

const getCouponUsages = async (
  id,
  params = {}
) => {
  const queryString = buildQueryString(params);

  const { data } = await apiClient.get(
    `/coupons/admin/${id}/usages${queryString}`
  );

  return data;
};

// ============================================
// CUSTOMER COUPON APIs
// ============================================

// Validate coupon before purchasing subscription

const validateCoupon = async (payload) => {
  const { data } = await apiClient.post(
    "/coupons/validate",
    {
      planId: payload.planId,

      couponCode:
        payload.couponCode.trim().toUpperCase(),
    }
  );

  return data;
};

const getAvailableCoupons = async (planId) => {
  const { data } = await apiClient.get(
    "/coupons/available",
    {
      params: {
        planId,
      },
    }
  );

  return data;
};

// ============================================
// CACHE INVALIDATION HELPER
// ============================================

const invalidateCouponQueries = async (
  queryClient
) => {
  await queryClient.invalidateQueries({
    queryKey: COUPON_QUERY_KEYS.all,
  });
};

// ============================================
// SUPER ADMIN QUERY HOOKS
// ============================================

// Get all coupons

export const useAdminCoupons = (
  params = {},
  options = {}
) => {
  return useQuery({
    queryKey:
      COUPON_QUERY_KEYS.adminCoupons(params),

    queryFn: () =>
      getAdminCoupons(params),

    staleTime: 0,

    retry: false,

    refetchInterval:
      COUPON_REFRESH_INTERVAL,

    refetchIntervalInBackground: false,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    ...options,
  });
};

// Get coupon details

export const useAdminCouponById = (
  id,
  options = {}
) => {
  return useQuery({
    queryKey:
      COUPON_QUERY_KEYS.adminDetail(id),

    queryFn: () =>
      getAdminCouponById(id),

    staleTime: 0,

    retry: false,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    ...options,

    enabled:
      Boolean(id) &&
      options.enabled !== false,
  });
};

// Get coupon usage history

export const useCouponUsages = (
  id,
  params = {},
  options = {}
) => {
  return useQuery({
    queryKey:
      COUPON_QUERY_KEYS.usages(id, params),

    queryFn: () =>
      getCouponUsages(id, params),

    staleTime: 0,

    retry: false,

    refetchInterval:
      COUPON_REFRESH_INTERVAL,

    refetchIntervalInBackground: false,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    ...options,

    enabled:
      Boolean(id) &&
      options.enabled !== false,
  });
};

// ============================================
// CREATE COUPON MUTATION
// ============================================

export const useCreateCoupon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCoupon,

    retry: false,

    onSuccess: async () => {
      await invalidateCouponQueries(
        queryClient
      );
    },
  });
};

// ============================================
// UPDATE COUPON MUTATION
// ============================================

export const useUpdateCoupon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCoupon,

    retry: false,

    onSuccess: async () => {
      await invalidateCouponQueries(
        queryClient
      );
    },
  });
};

// ============================================
// UPDATE COUPON STATUS MUTATION
// ============================================

export const useUpdateCouponStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCouponStatus,

    retry: false,

    onSuccess: async () => {
      await invalidateCouponQueries(
        queryClient
      );
    },
  });
};

// ============================================
// DELETE COUPON MUTATION
// ============================================

export const useDeleteCoupon = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCoupon,

    retry: false,

    onSuccess: async (_, id) => {
      queryClient.removeQueries({
        queryKey:
          COUPON_QUERY_KEYS.adminDetail(id),

        exact: true,
      });

      queryClient.removeQueries({
        queryKey: [
          "coupons",
          "admin",
          "usages",
          id,
        ],
      });

      await invalidateCouponQueries(
        queryClient
      );
    },
  });
};

// ============================================
// CUSTOMER VALIDATE COUPON MUTATION
// ============================================

export const useAvailableCoupons = (
  planId,
  options = {}
) => {
  return useQuery({
    queryKey:
      COUPON_QUERY_KEYS.available(planId),

    queryFn: () =>
      getAvailableCoupons(planId),

    enabled:
      Boolean(planId) && options.enabled !== false,

    staleTime: 60 * 1000,

    retry: false,
  });
};

export const useValidateCoupon = () => {
  return useMutation({
    mutationFn: validateCoupon,

    retry: false,
  });
};
