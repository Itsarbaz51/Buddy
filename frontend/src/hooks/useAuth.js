"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { apiClient } from "@/lib/apiClient";

// ============================================
// AUTH QUERY KEY
// ============================================

export const AUTH_QUERY_KEY = ["auth", "me"];

// ============================================
// AUTH ENDPOINTS
// ============================================

export const AUTH_ENDPOINTS = {
  login: "/auth/login",

  register: "/users/register",

  verifyOtp: "/users/verify-registration-otp",

  resendOtp: "/users/resend-registration-otp",

  me: "/auth/me",

  logout: "/auth/logout",

  // Customer Identity Verification

  verifications: "/users/verifications",

  verificationDetails: (id) =>
    `/users/${id}/verification`,

  updateVerification: (id) =>
    `/users/${id}/verification`,

  // Admin Customer Management

  adminCustomers: "/users/admin/customers",

  updateCustomerStatus: (id) =>
    `/users/admin/customers/${id}/status`,

  adminCustomerDetails: (id) =>
    `/users/admin/customers/${id}`,
};

// ============================================
// NOTIFICATION ENDPOINTS
// ============================================

const NOTIFICATION_ENDPOINTS = {
  unsubscribe: "/notifications/unsubscribe",
};

// ============================================
// CLEANUP CALL NOTIFICATIONS
// ============================================

const cleanupCallNotifications = async () => {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator)
  ) {
    return;
  }

  // Get registered service worker

  const registration =
    await navigator.serviceWorker.getRegistration(
      "/"
    );

  if (!registration) return;

  // Get current device push subscription

  if (registration.pushManager) {
    const subscription =
      await registration.pushManager.getSubscription();

    if (subscription) {
      // Deactivate subscription in backend

      await apiClient.post(
        NOTIFICATION_ENDPOINTS.unsubscribe,
        {
          endpoint: subscription.endpoint,
        }
      );

      // Remove subscription from browser

      await subscription.unsubscribe();
    }
  }

  // Close existing call notifications

  if (
    typeof registration.getNotifications ===
    "function"
  ) {
    const notifications =
      await registration.getNotifications();

    notifications.forEach((notification) => {
      if (
        notification.tag?.startsWith("call-")
      ) {
        notification.close();
      }
    });
  }
};

// ============================================
// CURRENT AUTHENTICATED USER
// ============================================

export const useCurrentUser = () => {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,

    queryFn: async () => {
      const { data } = await apiClient.get(
        AUTH_ENDPOINTS.me
      );

      return data;
    },

    retry: false,

    staleTime: 5 * 60 * 1000,

    refetchOnWindowFocus: false,
  });
};

// ============================================
// LOGIN
// ============================================

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials) => {
      const { data } = await apiClient.post(
        AUTH_ENDPOINTS.login,
        credentials
      );

      return data;
    },

    onSuccess: async () => {
      // Clear previous calling queries

      await queryClient.cancelQueries({
        queryKey: ["calls"],
      });

      await queryClient.cancelQueries({
        queryKey: ["notifications"],
      });

      queryClient.removeQueries({
        queryKey: ["calls"],
      });

      queryClient.removeQueries({
        queryKey: ["notifications"],
      });

      // Refresh authenticated user

      await queryClient.invalidateQueries({
        queryKey: AUTH_QUERY_KEY,
      });
    },
  });
};

// ============================================
// CUSTOMER REGISTRATION - OPTIMIZED
// ============================================

export const useRegister = (options = {}) => {
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post(
        AUTH_ENDPOINTS.register,
        payload,
        {
          timeout: 120000,

          onUploadProgress: (event) => {
            if (!event.total) return;

            const progress = Math.min(
              100,
              Math.round(
                (event.loaded * 100) / event.total
              )
            );

            options.onUploadProgress?.(progress);
          },
        }
      );

      return data;
    },

    retry: false,
  });
};

// ============================================
// VERIFY EMAIL OTP
// ============================================

export const useVerifyEmailOtp = () => {
  return useMutation({
    mutationFn: async (otpData) => {
      const { data } = await apiClient.post(
        AUTH_ENDPOINTS.verifyOtp,
        otpData
      );

      return data;
    },
  });
};

// ============================================
// RESEND EMAIL OTP
// ============================================

export const useResendEmailOtp = () => {
  return useMutation({
    mutationFn: async (emailData) => {
      const { data } = await apiClient.post(
        AUTH_ENDPOINTS.resendOtp,
        emailData
      );

      return data;
    },
  });
};

// ============================================
// LOGOUT
// ============================================

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Get current authenticated user

      const authData =
        queryClient.getQueryData(
          AUTH_QUERY_KEY
        );

      const currentUser =
        authData?.data?.user ||
        authData?.user ||
        authData?.data ||
        null;

      // ======================================
      // CLEANUP PUSH NOTIFICATIONS
      // ======================================

      // Notification APIs are customer-only.
      // Skip subscription cleanup for admins.

      if (
        currentUser?.role !== "SUPER_ADMIN"
      ) {
        await cleanupCallNotifications();
      }

      // ======================================
      // LOGOUT API
      // ======================================

      const { data } = await apiClient.post(
        AUTH_ENDPOINTS.logout
      );

      return data;
    },

    onSuccess: async () => {
      // ======================================
      // CANCEL RUNNING QUERIES
      // ======================================

      await Promise.all([
        queryClient.cancelQueries({
          queryKey: ["calls"],
        }),

        queryClient.cancelQueries({
          queryKey: ["notifications"],
        }),

        queryClient.cancelQueries({
          queryKey: ["auth"],
        }),

        queryClient.cancelQueries({
          queryKey: ["admin"],
        }),
      ]);

      // ======================================
      // CLEAR CURRENT USER
      // ======================================

      queryClient.setQueryData(
        AUTH_QUERY_KEY,
        null
      );

      // Global SocketProvider will disconnect
      // when authenticated user becomes null.

      // ======================================
      // CLEAR CALLING CACHE
      // ======================================

      queryClient.removeQueries({
        queryKey: ["calls"],
      });

      // ======================================
      // CLEAR NOTIFICATION CACHE
      // ======================================

      queryClient.removeQueries({
        queryKey: ["notifications"],
      });

      // ======================================
      // CLEAR ADMIN CACHE
      // ======================================

      queryClient.removeQueries({
        queryKey: ["admin"],
      });

      // ======================================
      // CLEAR OTHER AUTHENTICATION QUERIES
      // ======================================

      queryClient.removeQueries({
        predicate: (query) => {
          const key = query.queryKey;

          const isAuthQuery =
            key[0] === "auth";

          const isCurrentUserQuery =
            key.length === 2 &&
            key[0] === "auth" &&
            key[1] === "me";

          return (
            isAuthQuery &&
            !isCurrentUserQuery
          );
        },
      });
    },
  });
};

// ============================================
// GET CUSTOMER VERIFICATIONS BY STATUS
// ============================================

export const usePendingVerifications = (
  status = "PENDING"
) => {
  return useQuery({
    queryKey: [
      "auth",
      "verifications",
      status,
    ],

    queryFn: async () => {
      const { data } = await apiClient.get(
        AUTH_ENDPOINTS.verifications,
        {
          params: {
            status,
          },
        }
      );

      return data;
    },

    retry: false,
  });
};

// ============================================
// GET CUSTOMER VERIFICATION DETAILS
// ============================================

export const useVerificationDetails = (
  userId
) => {
  return useQuery({
    queryKey: [
      "auth",
      "verification",
      userId,
    ],

    queryFn: async () => {
      const { data } = await apiClient.get(
        AUTH_ENDPOINTS.verificationDetails(
          userId
        )
      );

      return data;
    },

    enabled: Boolean(userId),

    retry: false,
  });
};

// ============================================
// APPROVE / REJECT CUSTOMER VERIFICATION
// ============================================

export const useUpdateVerificationStatus =
  () => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: async ({
        userId,
        status,
        rejectionReason,
      }) => {
        const { data } =
          await apiClient.patch(
            AUTH_ENDPOINTS.updateVerification(
              userId
            ),
            {
              status,
              rejectionReason,
            }
          );

        return data;
      },

      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: [
            "auth",
            "verifications",
          ],
        });

        queryClient.invalidateQueries({
          queryKey: [
            "auth",
            "verification",
            variables.userId,
          ],
        });
      },
    });
  };

// ============================================
// GET ADMIN CUSTOMERS
// ============================================

export const getAdminCustomers = async ({
  page = 1,
  limit = 10,
  search = "",
  status = "ALL",
} = {}) => {
  const currentPage = Math.max(
    Number(page) || 1,
    1
  );

  const pageLimit = Math.min(
    Math.max(Number(limit) || 10, 1),
    100
  );

  if (
    !["ALL", "ACTIVE", "INACTIVE"].includes(
      status
    )
  ) {
    throw new Error(
      "Invalid account status"
    );
  }

  const { data } = await apiClient.get(
    AUTH_ENDPOINTS.adminCustomers,
    {
      params: {
        page: currentPage,

        limit: pageLimit,

        search: search.trim(),

        status,
      },
    }
  );

  // Return customer data from backend

  return data?.data ?? data;
};

// ============================================
// UPDATE CUSTOMER ACCOUNT STATUS
// ============================================

export const updateCustomerAccountStatus =
  async (userId, status) => {
    if (
      !["ACTIVE", "INACTIVE"].includes(
        status
      )
    ) {
      throw new Error(
        "Only ACTIVE and INACTIVE statuses are allowed"
      );
    }

    if (!userId) {
      throw new Error(
        "Customer ID is required"
      );
    }

    const { data } = await apiClient.patch(
      AUTH_ENDPOINTS.updateCustomerStatus(
        userId
      ),
      {
        status,
      }
    );

    return data?.data ?? data;
  };

// ============================================
// ADMIN CUSTOMERS QUERY HOOK
// ============================================

export const useAdminCustomers = (
  params = {}
) => {
  return useQuery({
    queryKey: [
      "admin",
      "customers",
      params,
    ],

    queryFn: async () => {
      const { data } = await apiClient.get(
        AUTH_ENDPOINTS.adminCustomers,
        {
          params,
        }
      );

      return data;
    },

    retry: false,
  });
};

// ============================================
// UPDATE CUSTOMER STATUS HOOK
// ============================================

export const useUpdateCustomerStatus =
  () => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: async ({
        userId,
        status,
      }) => {
        const { data } =
          await apiClient.patch(
            AUTH_ENDPOINTS.updateCustomerStatus(
              userId
            ),
            {
              status,
            }
          );

        return data;
      },

      onSuccess: (_, variables) => {
        // Refresh customers list

        queryClient.invalidateQueries({
          queryKey: [
            "admin",
            "customers",
          ],
        });

        // Refresh customer details

        queryClient.invalidateQueries({
          queryKey: [
            "admin",
            "customer",
            variables.userId,
          ],
        });
      },
    });
  };

// ============================================
// GET ADMIN CUSTOMER DETAILS
// ============================================

export const useAdminCustomerDetails = (
  id
) => {
  return useQuery({
    queryKey: [
      "admin",
      "customer",
      id,
    ],

    queryFn: async () => {
      const { data } = await apiClient.get(
        AUTH_ENDPOINTS.adminCustomerDetails(
          id
        )
      );

      return data;
    },

    enabled: Boolean(id),

    retry: false,
  });
};

// ============================================
// COMBINED AUTH HOOK
// ============================================

export const useAuth = () => {
  const currentUser = useCurrentUser();

  const login = useLogin();

  const register = useRegister();

  const verifyOtp = useVerifyEmailOtp();

  const resendOtp = useResendEmailOtp();

  const logout = useLogout();

  const user =
    currentUser.data?.data?.user ??
    currentUser.data?.user ??
    null;

  return {
    // ======================================
    // AUTHENTICATED USER
    // ======================================

    user,

    isAuthenticated: Boolean(user),

    isLoading: currentUser.isLoading,

    isFetching: currentUser.isFetching,

    authError: currentUser.error,

    // ======================================
    // LOGIN
    // ======================================

    login: login.mutateAsync,

    isLoggingIn: login.isPending,

    loginError: login.error,

    // ======================================
    // REGISTRATION
    // ======================================

    register: register.mutateAsync,

    isRegistering: register.isPending,

    registerError: register.error,

    // ======================================
    // VERIFY OTP
    // ======================================

    verifyOtp: verifyOtp.mutateAsync,

    isVerifyingOtp: verifyOtp.isPending,

    verifyOtpError: verifyOtp.error,

    // ======================================
    // RESEND OTP
    // ======================================

    resendOtp: resendOtp.mutateAsync,

    isResendingOtp: resendOtp.isPending,

    resendOtpError: resendOtp.error,

    // ======================================
    // LOGOUT
    // ======================================

    logout: logout.mutateAsync,

    isLoggingOut: logout.isPending,

    logoutError: logout.error,

    // ======================================
    // REFRESH USER
    // ======================================

    refetchUser: currentUser.refetch,
  };
};