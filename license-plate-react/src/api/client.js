// src/api/client.js
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path}`;

  const res = await fetch(url, {
    ...options,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("API error", res.status, text);
    throw new Error(`API error ${res.status}`);
  }

  // Try JSON, if not JSON just return text
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return res.text();
}

export const DetectionAPI = {
  /**
   * Send a frame (Blob or File) to backend /analyze/image
   */
  async analyzeImage(imageBlob) {
    const formData = new FormData();
    formData.append("file", imageBlob, "frame.jpg");

    const data = await apiFetch("/analyze/image", {
      method: "POST",
      body: formData,
    });

    return data;
  },

  /**
   * Search detections with filters and pagination
   * @param {Object} options - Search options
   * @param {string} options.plate - Filter by plate text (partial match)
   * @param {string} options.dateFrom - Start date (ISO format)
   * @param {string} options.dateTo - End date (ISO format)
   * @param {number} options.userId - Filter by owner ID
   * @param {string} options.source - Filter by source type
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.pageSize - Items per page (default: 20)
   * @returns {Promise<{items: Array, total: number, page: number, page_size: number, pages: number}>}
   */
  async search({
    plate = "",
    dateFrom,
    dateTo,
    userId,
    source,
    page = 1,
    pageSize = 20,
  } = {}) {
    const params = new URLSearchParams();
    if (plate) params.append("plate", plate);
    if (dateFrom) params.append("date_from", dateFrom);
    if (dateTo) params.append("date_to", dateTo);
    if (userId !== undefined && userId !== "")
      params.append("user_id", userId);
    if (source) params.append("source", source);
    params.append("page", page);
    params.append("page_size", pageSize);

    const data = await apiFetch(`/search?${params.toString()}`);
    return data;
  },

  /**
   * Export detections as CSV file (opens download in new tab)
   * @param {Object} filters - Same filter options as search
   */
  exportCSV({ plate = "", dateFrom, dateTo, minConfidence, source } = {}) {
    const params = new URLSearchParams();
    if (plate) params.append("plate", plate);
    if (dateFrom) params.append("date_from", dateFrom);
    if (dateTo) params.append("date_to", dateTo);
    if (minConfidence !== undefined && minConfidence !== "")
      params.append("min_confidence", minConfidence);
    if (source) params.append("source", source);

    // Open CSV download in new tab
    window.open(`${API_BASE}/export?${params.toString()}`, "_blank");
  },

  /**
   * List all detections with pagination
   * @param {number} page - Page number
   * @param {number} pageSize - Items per page
   */
  async list({ page = 1, pageSize = 20 } = {}) {
    const params = new URLSearchParams();
    params.append("page", page);
    params.append("page_size", pageSize);
    return apiFetch(`/detections?${params.toString()}`);
  },

  /**
   * Create a new detection record
   * @param {Object} data - Detection data (plate, confidence, source, user_id)
   */
  async create({ plate, confidence, source = "manual", user_id } = {}) {
    return apiFetch("/detections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plate, confidence, source, user_id }),
    });
  },

  /**
   * Get a single detection by ID
   * @param {number} id - Detection ID
   */
  async get(id) {
    return apiFetch(`/detections/${id}`);
  },

  /**
   * Update a detection record
   * @param {number} id - Detection ID
   * @param {Object} data - Fields to update (plate, confidence, source, user_id)
   */
  async update(id, { plate, confidence, source, user_id } = {}) {
    const body = {};
    if (plate !== undefined) body.plate = plate;
    if (confidence !== undefined) body.confidence = confidence;
    if (source !== undefined) body.source = source;
    if (user_id !== undefined) body.user_id = user_id;

    return apiFetch(`/detections/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  },

  /**
   * Delete a detection record
   * @param {number} id - Detection ID
   */
  async delete(id) {
    return apiFetch(`/detections/${id}`, {
      method: "DELETE",
    });
  },

  /**
   * Delete all detection records
   */
  async deleteAll() {
    return apiFetch("/detections", {
      method: "DELETE",
    });
  },
};

export const UsersAPI = {
  /**
   * Create an owner with optional ID card image and plate image
   */
  async create({ fullName, phone, idImageFile, plateImageFile }) {
    const formData = new FormData();
    formData.append("full_name", fullName);
    if (phone) formData.append("phone", phone);
    if (idImageFile) formData.append("id_image", idImageFile);
    if (plateImageFile) formData.append("plate_image", plateImageFile);

    const user = await apiFetch("/users/", {
      method: "POST",
      body: formData,
    });
    return user;
  },

  /**
   * List all owners
   */
  async list() {
    return apiFetch("/users/");
  },
};

export { API_BASE };
