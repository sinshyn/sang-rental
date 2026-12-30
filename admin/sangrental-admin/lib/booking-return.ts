export function returnConfirmation(returnUtc: string, amount: string, now = Date.now()): string {
  const deadline = Date.parse(/(?:Z|[+-]\d\d:\d\d)$/i.test(returnUtc) ? returnUtc : `${returnUtc}Z`);
  const early = Number.isFinite(deadline) && now < deadline;
  const question = early ? "Đơn chưa đến hạn trả xe. Xác nhận khách trả xe trước hạn?" : "Xác nhận đã thu hồi xe?";
  return `${question} Số tiền còn lại theo đơn: ${amount}. Vui lòng kiểm tra và thu nếu khách chưa thanh toán.`;
}
