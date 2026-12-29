"use client";

import Swal from "sweetalert2";

export const NotificationService = {
  success: (text: string, target?: HTMLElement) => Swal.fire({ icon: "success", text, target }),
  error: (text: string, target?: HTMLElement) => Swal.fire({ icon: "error", text, target }),
  warning: (text: string, target?: HTMLElement) => Swal.fire({ icon: "warning", text, target }),
  info: (text: string, target?: HTMLElement) => Swal.fire({ icon: "info", text, target }),
  confirm: async (text: string, target?: HTMLElement) => (await Swal.fire({ icon: "question", text, target, showCancelButton: true, confirmButtonText: "Xác nhận", cancelButtonText: "Hủy" })).isConfirmed,
  loading: (text: string) => { void Swal.fire({ text, allowOutsideClick: false, didOpen: () => Swal.showLoading() }); },
  closeLoading: () => Swal.close(),
  toast: (text: string) => Swal.fire({ toast: true, position: "top-end", icon: "success", text, showConfirmButton: false, timer: 3000 }),
};
