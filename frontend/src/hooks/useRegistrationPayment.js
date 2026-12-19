
"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { apiClient } from "@/lib/apiClient";

// ============================================
// API ENDPOINTS
// ============================================

export const REGISTRATION_PAYMENT_ENDPOINTS = {
  createOrder: "/registration-payments/create-order",
  verifyPayment: "/registration-payments/verify",
  getAll: "/registration-payments",
  getById: (id) => `/registration-payments/${id}`,
  publicSettings: "/registration-payments/settings",
  adminSettings: "/registration-payments/admin/settings",
};

export const useRegistrationPaymentSettings = (admin = false) => {
  return useQuery({
    queryKey: ["registration-payment-settings", admin ? "admin" : "public"],
    queryFn: async () => {
      const { data } = await apiClient.get(
        admin
          ? REGISTRATION_PAYMENT_ENDPOINTS.adminSettings
          : REGISTRATION_PAYMENT_ENDPOINTS.publicSettings
      );
      return data;
    },
  });
};

export const useUpdateRegistrationPaymentSettings = () => {
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.patch(
        REGISTRATION_PAYMENT_ENDPOINTS.adminSettings,
        payload
      );
      return data;
    },
  });
};

// ============================================
// REGISTRATION PAYMENT APIs
// ============================================

// Create Registration Payment Order
export const useCreateRegistrationOrder = () => {
  return useMutation({
    mutationFn: async ({ pendingRegistrationId }) => {
      const { data } = await apiClient.post(
        REGISTRATION_PAYMENT_ENDPOINTS.createOrder,
        { pendingRegistrationId }
      );

      return data;
    },
  });
};

// Verify Registration Payment
export const useVerifyRegistrationPayment = () => {
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post(
        REGISTRATION_PAYMENT_ENDPOINTS.verifyPayment,
        payload
      );

      return data;
    },
  });
};

// Get All Registration Payments (Super Admin)
export const useRegistrationPayments = ({
  page = 1,
  limit = 10,
  status,
} = {}) => {
  return useQuery({
    queryKey: ["registration-payments", page, limit, status],
    queryFn: async () => {
      const { data } = await apiClient.get(
        REGISTRATION_PAYMENT_ENDPOINTS.getAll,
        {
          params: { page, limit, status },
        }
      );

      return data;
    },
  });
};

// Get Registration Payment By ID (Super Admin)
export const useRegistrationPaymentById = (id) => {
  return useQuery({
    queryKey: ["registration-payment", id],
    queryFn: async () => {
      const { data } = await apiClient.get(
        REGISTRATION_PAYMENT_ENDPOINTS.getById(id)
      );

      return data;
    },
    enabled: Boolean(id),
  });
};
