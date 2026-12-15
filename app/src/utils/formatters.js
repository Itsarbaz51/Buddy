export const formatPrice = (value) => {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};

export const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatTime = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDateTime = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatLastSeen = (value) => {
  if (!value) return "Offline";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Offline";

  const now = new Date();
  const minutesAgo = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60000));
  const time = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  if (minutesAgo < 1) return "Last seen just now";
  if (minutesAgo < 60) return `Last seen ${minutesAgo}m ago`;
  if (date.toDateString() === now.toDateString()) return `Last seen today at ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return `Last seen yesterday at ${time}`;
  return `Last seen ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} at ${time}`;
};

export const formatLabel = (value) => {
  return String(value || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const getImageUrl = (image) => {
  if (!image) return null;
  if (typeof image === "string") return image.trim() || null;
  return image.url || image.secure_url || image.imageUrl || null;
};

export const getCompanionsFromResponse = (response) => {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.companions)) return data.companions;
  if (Array.isArray(data?.profiles)) return data.profiles;
  if (Array.isArray(data?.data?.companions)) return data.data.companions;
  if (Array.isArray(data?.data?.profiles)) return data.data.profiles;
  return [];
};

export const getBookingsFromResponse = (response) => {
  const candidates = [
    response?.data?.bookings,
    response?.data?.items,
    response?.data?.data?.bookings,
    response?.data?.data?.items,
    response?.data?.data,
    response?.bookings,
    response?.items,
    response?.data,
  ];
  return candidates.find(Array.isArray) || [];
};

export const getCompanionProfileFromResponse = (response) => {
  if (!response) return null;
  const sources = [
    response?.data?.profile,
    response?.data?.companionProfile,
    response?.data?.data?.profile,
    response?.data?.data?.companionProfile,
    response?.data?.data,
    response?.data,
    response?.profile,
    response?.companionProfile,
  ];
  for (const item of sources) {
    if (item && typeof item === "object" && !Array.isArray(item) && item.id) {
      return item;
    }
  }
  return null;
};
