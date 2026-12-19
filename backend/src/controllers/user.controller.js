
import * as UserService from "../services/user.service.js";
import imagekit from "../config/imagekit.js";

const handleError = (res, error) => {
  console.error("User API Error:", error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Internal server error",
  });
};

// Upload a single image to ImageKit
const uploadUserImage = async (file, folder) => {
  if (!file) return null;

  const result = await imagekit.upload({
    file: file.buffer,
    fileName: `${Date.now()}-${file.originalname.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    )}`,
    folder,
    useUniqueFileName: true,
  });

  return {
    url: result.url,
    fileId: result.fileId,
    name: result.name,
  };
};

// POST /users/register
export const register = async (req, res) => {
  try {
    const profilePhotoFile = req.files?.profilePhoto?.[0] || null;
    const galleryPhotoFiles = req.files?.galleryPhotos || [];
    const verificationSelfieFile =
      req.files?.verificationSelfie?.[0] || null;

    // Upload profile photo
    const profilePhoto = await uploadUserImage(
      profilePhotoFile,
      "/buddy/customers"
    );

    // Upload gallery photos
    const galleryResults = await Promise.all(
      galleryPhotoFiles.map((file) =>
        uploadUserImage(file, "/buddy/customers/gallery")
      )
    );

    // Upload verification selfie
    const verificationSelfie = await uploadUserImage(
      verificationSelfieFile,
      "/buddy/customers/verification"
    );

    const result = await UserService.registerCustomer({
      ...req.body,

      profilePhoto: profilePhoto?.url || null,

      galleryPhotos: galleryResults.map((image) => image.url),

      verificationSelfieKey: verificationSelfie?.fileId || null,
    });

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully. Please verify your email",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// POST /users/verify-registration-otp
export const verifyRegistrationOtp = async (req, res) => {
  try {
    const result = await UserService.verifyRegistrationOtp(req.body);
    const paymentRequired =
      result.paymentRequired === true ||
      result.registrationPaymentRequired === true;

    return res.status(200).json({
      success: true,
      message: paymentRequired
        ? "OTP verified successfully. Please complete registration payment"
        : "OTP verified successfully. Registration completed",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// POST /users/resend-registration-otp
export const resendRegistrationOtp = async (req, res) => {
  try {
    const result = await UserService.resendRegistrationOtp(req.body);

    return res.status(200).json({
      success: true,
      message: "A new OTP has been sent to your email",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /users/me
export const getMyProfile = async (req, res) => {
  try {
    const user = await UserService.getMyProfile(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// PUT /users/me
export const updateMyProfile = async (req, res) => {
  try {
    const user = await UserService.updateMyProfile(
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// GET /users/verifications
export const getPendingVerifications = async (req, res) => {
  try {
    const status = req.query.status || "PENDING";

    const users = await UserService.getPendingVerifications(status);

    return res.status(200).json({
      success: true,
      message: "Customer verifications fetched successfully",
      data: { users },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /users/:id/verification
export const getVerificationDetails = async (req, res) => {
  try {
    const user = await UserService.getVerificationDetails(req.params.id);

    let verificationSelfieUrl = null;

    if (user.verificationSelfieKey) {
      const imageDetails = await imagekit.getFileDetails(
        user.verificationSelfieKey
      );

      verificationSelfieUrl = imageDetails.url;
    }

    const {
      verificationSelfieKey,
      ...customerDetails
    } = user;

    return res.status(200).json({
      success: true,
      message: "Customer verification details fetched successfully",
      data: {
        user: {
          ...customerDetails,
          verificationSelfieUrl,
        },
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// PATCH /users/:id/verification
export const updateVerificationStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    const result = await UserService.updateVerificationStatus(
      req.params.id,
      status,
      rejectionReason
    );

    return res.status(200).json({
      success: true,
      message:
        status === "APPROVED"
          ? "Customer identity verified successfully"
          : "Customer identity verification rejected",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


export const getAdminCustomers = async (req, res) => {
  try {
    const result = await UserService.getAdminCustomers({
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      status: req.query.status || "ALL",
    });

    return res.status(200).json({
      success: true,
      message: "Customers fetched successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateCustomerAccountStatus = async (req, res) => {
  try {
    const user = await UserService.updateCustomerAccountStatus(
      req.params.id,
      req.body.status
    );

    return res.status(200).json({
      success: true,
      message: "Customer account status updated successfully",
      data: { user },
    });
  } catch (error) {
    return handleError(res, error);
  }
};


export const getAdminCustomerDetails = async (req, res) => {
  try {
    const customer = await UserService.getAdminCustomerDetails(
      req.params.id
    );

    let verificationSelfieUrl = null;

    if (customer.verificationSelfieKey) {
      const imageDetails = await imagekit.getFileDetails(
        customer.verificationSelfieKey
      );

      verificationSelfieUrl = imageDetails.url;
    }

    const { verificationSelfieKey, ...customerDetails } = customer;

    return res.status(200).json({
      success: true,
      message: "Customer details fetched successfully",
      data: {
        customer: {
          ...customerDetails,
          verificationSelfieUrl,
        },
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

