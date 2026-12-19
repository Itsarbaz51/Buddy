
import { prisma } from "../config/db.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const companionSelect = {
  id: true,
  userId: true,
  bio: true,
  languages: true,
  interests: true,
  activities: true,
  hourlyRate: true,
  status: true,
  rejectionReason: true,
  submittedAt: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      gender: true,
      state: true,
      city: true,
      profilePhoto: true,
      galleryPhotos: true,
    },
  },
};

const checkCustomer = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    throw createError("User not found", 404);
  }

  if (user.role !== "CUSTOMER") {
    throw createError("Only customers can create companion profiles", 403);
  }

  if (user.status !== "ACTIVE") {
    throw createError("Your account is not active", 403);
  }

  return user;
};

// Check active subscription
const checkActiveSubscription = async (userId) => {
  const setting = await prisma.subscriptionSetting.findUnique({
    where: { id: "default" },
  });
  if (!setting?.required) return null;

  const subscription = await prisma.subscription.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      expiresAt: {
        gt: new Date(),
      },
    },
    select: {
      id: true,
      status: true,
      expiresAt: true,
    },
  });

  if (!subscription) {
    throw createError(
      "Active subscription required. Please purchase a subscription plan to create a companion profile.",
      403
    );
  }

  return subscription;
};

// Create companion profile
export const createCompanionProfile = async (userId, data) => {
  await checkCustomer(userId);

  // Check active subscription
  await checkActiveSubscription(userId);

  const existingProfile = await prisma.companionProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (existingProfile) {
    throw createError("Companion profile already exists", 409);
  }

  return prisma.companionProfile.create({
    data: {
      userId,
      bio: data.bio,
      languages: data.languages,
      interests: data.interests,
      activities: data.activities,
      hourlyRate: data.hourlyRate,
      status: "DRAFT",
    },
    select: companionSelect,
  });
};

// Get logged-in customer's companion profile
export const getMyCompanionProfile = async (userId) => {
  await checkCustomer(userId);

  const profile = await prisma.companionProfile.findUnique({
    where: { userId },
    select: companionSelect,
  });

  if (!profile) {
    throw createError("Companion profile not found", 404);
  }

  return profile;
};

// Update companion profile
export const updateCompanionProfile = async (userId, data) => {
  await checkCustomer(userId);

  const profile = await prisma.companionProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw createError("Companion profile not found", 404);
  }

  if (!["DRAFT", "REJECTED"].includes(profile.status)) {
    throw createError(
      "Only draft or rejected profiles can be updated",
      403
    );
  }

  return prisma.companionProfile.update({
    where: { userId },
    data: {
      bio: data.bio,
      languages: data.languages,
      interests: data.interests,
      activities: data.activities,
      hourlyRate: data.hourlyRate,
      status: "DRAFT",
      rejectionReason: null,
      submittedAt: null,
    },
    select: companionSelect,
  });
};

// Submit companion profile for admin approval
export const submitCompanionProfile = async (userId) => {
  await checkCustomer(userId);

  // Check active subscription
  await checkActiveSubscription(userId);

  const profile = await prisma.companionProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw createError("Please create your companion profile first", 404);
  }

  if (!["DRAFT", "REJECTED"].includes(profile.status)) {
    throw createError(
      "Only draft or rejected profiles can be submitted",
      400
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      profilePhoto: true,
    },
  });

  if (!user?.profilePhoto) {
    throw createError("Profile photo is required before submission", 400);
  }

  if (!profile.bio || profile.bio.trim().length < 30) {
    throw createError("A bio of at least 30 characters is required", 400);
  }

  if (!Array.isArray(profile.activities) || profile.activities.length === 0) {
    throw createError("Please select at least one activity", 400);
  }

  return prisma.companionProfile.update({
    where: { userId },
    data: {
      status: "PENDING",
      submittedAt: new Date(),
      rejectionReason: null,
      reviewedAt: null,
      reviewedById: null,
    },
    select: companionSelect,
  });
};


export const getAllCompanionProfiles = async (filters) => {
  const {
    page,
    limit,
    search,
    status,
    gender,
    city,
    state,
    sortBy,
    sortOrder,
  } = filters;

  const where = {
    ...(status && { status }),

    user: {
      ...(gender && { gender }),

      ...(city && {
        city: {
          contains: city,
        },
      }),

      ...(state && {
        state: {
          contains: state,
        },
      }),

      ...(search && {
        OR: [
          {
            name: {
              contains: search,
            },
          },
          {
            city: {
              contains: search,
            },
          },
          {
            state: {
              contains: search,
            },
          },
        ],
      }),
    },
  };

  const [profiles, total] = await prisma.$transaction([
    prisma.companionProfile.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        [sortBy]: sortOrder,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            gender: true,
            state: true,
            city: true,
            profilePhoto: true,
            galleryPhotos: true,
            status: true,
          },
        },
      },
    }),

    prisma.companionProfile.count({ where }),
  ]);

  return {
    profiles,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// Get companion profile by ID
export const getCompanionProfileById = async (id) => {
  const profile = await prisma.companionProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          gender: true,
          state: true,
          city: true,
          profilePhoto: true,
          galleryPhotos: true,
          status: true,
          emailVerified: true,
          phoneVerified: true,
          createdAt: true,
        },
      },
    },
  });

  if (!profile) {
    throw createError("Companion profile not found", 404);
  }

  return profile;
};

// Update companion profile status
export const updateCompanionProfileStatus = async (
  id,
  adminId,
  data
) => {
  const profile = await prisma.companionProfile.findUnique({
    where: { id },
  });

  if (!profile) {
    throw createError("Companion profile not found", 404);
  }

  const { status, rejectionReason } = data;

  if (
    ["REJECTED", "SUSPENDED"].includes(status) &&
    !rejectionReason?.trim()
  ) {
    throw createError("Rejection reason is required", 400);
  }

  if (profile.status === "PENDING") {
    if (!["APPROVED", "REJECTED"].includes(status)) {
      throw createError(
        "Pending profiles can only be approved or rejected",
        400
      );
    }
  } else if (
    profile.status === "APPROVED" &&
    status === "SUSPENDED"
  ) {
    // Approved profiles can be suspended by admin.
  } else {
    throw createError(
      `Cannot change profile status from ${profile.status} to ${status}`,
      400
    );
  }

  return prisma.companionProfile.update({
    where: { id },
    data: {
      status,
      rejectionReason:
        ["REJECTED", "SUSPENDED"].includes(status)
          ? rejectionReason
          : null,
      reviewedAt: new Date(),
      reviewedById: adminId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
        },
      },
    },
  });
};

const publicCompanionSelect = {
  id: true,
  bio: true,
  languages: true,
  interests: true,
  activities: true,
  hourlyRate: true,
  createdAt: true,

  user: {
    select: {
      id: true,
      name: true,
      gender: true,
      state: true,
      city: true,
      profilePhoto: true,
      galleryPhotos: true,
    },
  },
};

export const getPublicCompanionProfiles = async (
  filters,
  currentUserId = null
) => {
  const {
    page,
    limit,
    search,
    gender,
    state,
    city,
    minHourlyRate,
    maxHourlyRate,
    activity,
    language,
    sortBy,
    sortOrder,
  } = filters;

  const where = {
    status: "APPROVED",

    ...(currentUserId && {
      userId: {
        not: currentUserId,
      },
    }),

    user: {
      ...(gender && { gender }),

      ...(state && {
        state: {
          contains: state,
        },
      }),

      ...(city && {
        city: {
          contains: city,
        },
      }),
    },

    ...(search && {
      OR: [
        { bio: { contains: search } },
        {
          user: {
            name: {
              contains: search,
            },
          },
        },
        {
          user: {
            city: {
              contains: search,
            },
          },
        },
        {
          user: {
            state: {
              contains: search,
            },
          },
        },
      ],
    }),

    ...(minHourlyRate !== undefined || maxHourlyRate !== undefined
      ? {
        hourlyRate: {
          ...(minHourlyRate !== undefined && {
            gte: minHourlyRate,
          }),
          ...(maxHourlyRate !== undefined && {
            lte: maxHourlyRate,
          }),
        },
      }
      : {}),
  };

  const profiles = await prisma.companionProfile.findMany({
    where,
    select: publicCompanionSelect,
    orderBy: {
      [sortBy]: sortOrder,
    },
  });

  // Filter JSON fields after fetching approved profiles.
  const filteredProfiles = profiles.filter((profile) => {
    const activities = Array.isArray(profile.activities)
      ? profile.activities
      : [];

    const languages = Array.isArray(profile.languages)
      ? profile.languages
      : [];

    const activityMatch =
      !activity || activities.includes(activity);

    const languageMatch =
      !language ||
      languages.some(
        (item) =>
          typeof item === "string" &&
          item.toLowerCase() === language.toLowerCase()
      );

    return activityMatch && languageMatch;
  });

  const total = filteredProfiles.length;
  const skip = (page - 1) * limit;

  return {
    profiles: filteredProfiles.slice(skip, skip + limit),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

export const getPublicCompanionProfileById = async (
  id,
  currentUserId = null
) => {
  const profile = await prisma.companionProfile.findFirst({
    where: {
      status: "APPROVED",
      OR: [
        { id },
        { userId: id },
      ],

      ...(currentUserId && {
        userId: {
          not: currentUserId,
        },
      }),
    },
    select: publicCompanionSelect,
  });

  if (!profile) {
    throw createError("Companion profile not found", 404);
  }

  return profile;
};

export const getPublicCompanionFilters = async () => {
  const profiles = await prisma.companionProfile.findMany({
    where: {
      status: "APPROVED",
    },
    select: {
      activities: true,
      languages: true,
      user: {
        select: {
          gender: true,
          state: true,
          city: true,
        },
      },
    },
  });

  const uniqueValues = (values) =>
    [...new Set(values.filter(Boolean))].sort((a, b) =>
      String(a).localeCompare(String(b))
    );

  const activities = [];
  const languages = [];

  profiles.forEach((profile) => {
    if (Array.isArray(profile.activities)) {
      activities.push(...profile.activities);
    }

    if (Array.isArray(profile.languages)) {
      languages.push(...profile.languages);
    }
  });

  return {
    genders: uniqueValues(
      profiles.map((profile) => profile.user?.gender)
    ),
    states: uniqueValues(
      profiles.map((profile) => profile.user?.state)
    ),
    cities: uniqueValues(
      profiles.map((profile) => profile.user?.city)
    ),
    activities: uniqueValues(activities),
    languages: uniqueValues(languages),
  };
};