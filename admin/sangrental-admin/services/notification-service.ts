"use client";

import Swal from "sweetalert2";

export const NotificationService = {
  success: (text: string) => Swal.fire({ icon: "success", text }),
  error: (text: string) => Swal.fire({ icon: "error", text }),
  warning: (text: string) => Swal.fire({ icon: "warning", text }),
  info: (text: string) => Swal.fire({ icon: "info", text }),
  confirm: async (text: string) => (await Swal.fire({ icon: "question", text, showCancelButton: true, confirmButtonText: "Xác nhận", cancelButtonText: "Hủy" })).isConfirmed,
  loading: (text: string) => { void Swal.fire({ text, allowOutsideClick: false, didOpen: () => Swal.showLoading() }); },
  closeLoading: () => Swal.close(),
  toast: (text: string) => Swal.fire({ toast: true, position: "top-end", icon: "success", text, showConfirmButton: false, timer: 3000 }),
};
