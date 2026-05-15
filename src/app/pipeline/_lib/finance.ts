import {
  FinanceCurrency,
  FinanceSnapshot,
  FinanceUpcomingItem,
  PipelineFinanceExpense,
  PipelineFinanceHosting,
  PipelineFinanceReserve,
  PipelineFinanceSettings,
  PipelineLead,
} from "./types";

export const FINANCE_DEFAULT_EXCHANGE_RATE = 4000;
export const FINANCE_LOVABLE_MONTHLY_USD = 25;
export const FINANCE_CHATGPT_MONTHLY_USD = 20;
export const FINANCE_HOSTING_MONTHLY_USD = 25;
export const FINANCE_HOSTING_ANNUAL_MONTHLY_USD = 20;

function toDateKey(dateString: string | null | undefined): string {
  return (dateString ?? "").slice(0, 10);
}

function startOfDay(dateString: string): Date | null {
  const date = new Date(`${dateString}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addMonths(dateString: string, months: number): string | null {
  const base = startOfDay(dateString);
  if (!base || !Number.isFinite(months) || months <= 0) {
    return null;
  }

  const next = new Date(base);
  next.setMonth(next.getMonth() + months);
  return next.toISOString().slice(0, 10);
}

function getDaysUntil(dateString: string | null | undefined, today = new Date()): number | null {
  if (!dateString) {
    return null;
  }

  const target = startOfDay(dateString);
  if (!target) {
    return null;
  }

  const current = new Date(today);
  current.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - current.getTime();
  return Math.round(diffMs / 86400000);
}

function getToneByDays(daysUntil: number | null): FinanceUpcomingItem["tone"] {
  if (daysUntil === null) {
    return "info";
  }

  if (daysUntil < 0 || daysUntil <= 7) {
    return "critical";
  }

  if (daysUntil <= 30) {
    return "warning";
  }

  return "info";
}

function getReserveEffectiveDate(reserve: PipelineFinanceReserve): string | null {
  if (reserve.renewalDate) {
    return reserve.renewalDate;
  }

  if (reserve.coverageStartDate && reserve.coverageMonths) {
    return addMonths(reserve.coverageStartDate, reserve.coverageMonths);
  }

  return null;
}

function getReserveSubtitle(reserve: PipelineFinanceReserve): string {
  if (reserve.reserveType === "subscription") {
    return "Bolsillo para suscripcion fija";
  }

  if (reserve.reserveType === "domain") {
    return "Bolsillo de dominio";
  }

  if (reserve.reserveType === "hosting") {
    return "Bolsillo de hosting";
  }

  if (reserve.reserveType === "lovable") {
    return reserve.coverageMonths
      ? `Lovable cubierto por ${reserve.coverageMonths} mes(es)`
      : "Bolsillo para Lovable";
  }

  if (reserve.reserveType === "chatgpt") {
    return reserve.coverageMonths
      ? `ChatGPT cubierto por ${reserve.coverageMonths} mes(es)`
      : "Bolsillo para ChatGPT";
  }

  if (reserve.reserveType === "buffer") {
    return "Bolsillo operativo";
  }

  if (reserve.reserveType === "tax") {
    return "Bolsillo de impuestos";
  }

  return "Bolsillo personalizado";
}

function getExpenseMonthlyEquivalentCop(
  expense: PipelineFinanceExpense,
  exchangeRateUsdToCop: number,
): number {
  if (expense.status === "paused") {
    return 0;
  }

  const amountCop = convertToCop(expense.amount, expense.currency, exchangeRateUsdToCop);

  if (expense.frequency === "monthly") {
    return amountCop;
  }

  if (expense.frequency === "annual") {
    return amountCop / 12;
  }

  return 0;
}

function getHostingMonthlyEquivalentUsd(hosting: PipelineFinanceHosting): number {
  return hosting.plan === "annual" ? hosting.amountCharged / 12 : hosting.amountCharged;
}

function getToolCostCop(
  expenses: PipelineFinanceExpense[],
  exchangeRateUsdToCop: number,
  toolName: "Lovable" | "ChatGPT",
  fallbackUsd: number,
): number {
  const matching = expenses.filter(
    (expense) => expense.name.trim().toLowerCase() === toolName.toLowerCase() && expense.status !== "paused",
  );

  if (matching.length === 0) {
    return fallbackUsd * exchangeRateUsdToCop;
  }

  return matching.reduce(
    (acc, expense) => acc + getExpenseMonthlyEquivalentCop(expense, exchangeRateUsdToCop),
    0,
  );
}

function reserveMatchesExpenseName(
  reserve: PipelineFinanceReserve,
  expenses: PipelineFinanceExpense[],
  name: string,
): boolean {
  if (reserve.reserveType === "lovable" && name.toLowerCase() === "lovable") {
    return true;
  }

  if (reserve.reserveType === "chatgpt" && name.toLowerCase() === "chatgpt") {
    return true;
  }

  if (!reserve.expenseId) {
    return false;
  }

  return expenses.some(
    (expense) =>
      expense.id === reserve.expenseId &&
      expense.name.trim().toLowerCase() === name.toLowerCase(),
  );
}

export function convertToCop(
  amount: number,
  currency: FinanceCurrency,
  exchangeRateUsdToCop: number,
): number {
  return currency === "USD" ? amount * exchangeRateUsdToCop : amount;
}

export function convertToUsd(
  amount: number,
  currency: FinanceCurrency,
  exchangeRateUsdToCop: number,
): number {
  if (currency === "USD") {
    return amount;
  }

  return exchangeRateUsdToCop > 0 ? amount / exchangeRateUsdToCop : 0;
}

export function buildFinanceSnapshot(
  leads: PipelineLead[],
  expenses: PipelineFinanceExpense[],
  reserves: PipelineFinanceReserve[],
  hosting: PipelineFinanceHosting[],
  settings: PipelineFinanceSettings,
): FinanceSnapshot {
  const exchangeRateUsdToCop = settings.exchangeRateUsdToCop || FINANCE_DEFAULT_EXCHANGE_RATE;
  const today = new Date();
  const todayKey = toDateKey(today.toISOString());
  const wonLeads = leads.filter((lead) => lead.estado === "Cerrado Ganado");
  const activeReserves = reserves.filter((reserve) => reserve.status !== "released");

  const pipelineCollected = wonLeads.reduce((acc, lead) => acc + (lead.montoPagado ?? 0), 0);
  const pipelinePending = wonLeads.reduce((acc, lead) => acc + Math.max(lead.saldoPendiente ?? 0, 0), 0);

  const hostingCollected = hosting.reduce((acc, item) => {
    if (item.paymentStatus !== "paid") {
      return acc;
    }

    return acc + convertToCop(item.amountCharged, item.currency, exchangeRateUsdToCop);
  }, 0);

  const hostingPending = hosting.reduce((acc, item) => {
    if (item.paymentStatus === "paid") {
      return acc;
    }

    return acc + convertToCop(item.amountCharged, item.currency, exchangeRateUsdToCop);
  }, 0);

  const paidExpenseCashOut = expenses.reduce((acc, item) => {
    if (item.status !== "paid") {
      return acc;
    }

    return acc + convertToCop(item.amount, item.currency, exchangeRateUsdToCop);
  }, 0);

  const reservedDomain = activeReserves.reduce((acc, item) => {
    if (item.reserveType !== "domain") {
      return acc;
    }

    return acc + convertToCop(item.amount, item.currency, exchangeRateUsdToCop);
  }, 0);

  const reservedHosting = activeReserves.reduce((acc, item) => {
    if (item.reserveType !== "hosting") {
      return acc;
    }

    return acc + convertToCop(item.amount, item.currency, exchangeRateUsdToCop);
  }, 0);

  const reservedLovable = activeReserves.reduce((acc, item) => {
    if (!reserveMatchesExpenseName(item, expenses, "Lovable")) {
      return acc;
    }

    return acc + convertToCop(item.amount, item.currency, exchangeRateUsdToCop);
  }, 0);

  const reservedChatgpt = activeReserves.reduce((acc, item) => {
    if (!reserveMatchesExpenseName(item, expenses, "ChatGPT")) {
      return acc;
    }

    return acc + convertToCop(item.amount, item.currency, exchangeRateUsdToCop);
  }, 0);

  const reservedOperations = activeReserves.reduce((acc, item) => {
    if (!["buffer", "tax", "custom"].includes(item.reserveType)) {
      return acc;
    }

    return acc + convertToCop(item.amount, item.currency, exchangeRateUsdToCop);
  }, 0);

  const restrictedMoney =
    reservedDomain + reservedHosting + reservedLovable + reservedChatgpt + reservedOperations;

  const totalCollected = pipelineCollected + hostingCollected;
  const freeCash = totalCollected - paidExpenseCashOut - restrictedMoney;

  const monthlyFixedExpenses = expenses.reduce(
    (acc, item) => acc + getExpenseMonthlyEquivalentCop(item, exchangeRateUsdToCop),
    0,
  );

  const estimatedProfit = freeCash - monthlyFixedExpenses;
  const hostingIncomeMonthlyUsd = hosting.reduce((acc, item) => {
    if (item.paymentStatus !== "paid") {
      return acc;
    }

    return acc + convertToUsd(getHostingMonthlyEquivalentUsd(item), item.currency, exchangeRateUsdToCop);
  }, 0);
  const hostingIncomeMonthly = hostingIncomeMonthlyUsd * exchangeRateUsdToCop;

  const lovableMonthlyCost = getToolCostCop(
    expenses,
    exchangeRateUsdToCop,
    "Lovable",
    FINANCE_LOVABLE_MONTHLY_USD,
  );
  const chatgptMonthlyCost = getToolCostCop(
    expenses,
    exchangeRateUsdToCop,
    "ChatGPT",
    FINANCE_CHATGPT_MONTHLY_USD,
  );

  const lovableReservedMonths =
    lovableMonthlyCost > 0 ? Number((reservedLovable / lovableMonthlyCost).toFixed(1)) : 0;
  const chatgptReservedMonths =
    chatgptMonthlyCost > 0 ? Number((reservedChatgpt / chatgptMonthlyCost).toFixed(1)) : 0;
  const lovableCoverageRatio = lovableMonthlyCost > 0 ? reservedLovable / lovableMonthlyCost : 0;
  const lovableCoverageGap = reservedLovable - lovableMonthlyCost;
  const fixedCostsCovered = freeCash >= monthlyFixedExpenses;

  const upcomingItems: FinanceUpcomingItem[] = [];

  for (const expense of expenses) {
    if (expense.status === "paused") {
      continue;
    }

    const daysUntil = getDaysUntil(expense.date, today);
    if (daysUntil === null || daysUntil > 60) {
      continue;
    }

    upcomingItems.push({
      id: `expense-${expense.id}`,
      kind: "expense",
      title: expense.name,
      subtitle:
        expense.frequency === "monthly"
          ? "Gasto mensual"
          : expense.frequency === "annual"
            ? "Gasto anual"
            : "Gasto puntual",
      dueDate: expense.date,
      amount: convertToCop(expense.amount, expense.currency, exchangeRateUsdToCop),
      tone: getToneByDays(daysUntil),
    });
  }

  for (const reserve of activeReserves) {
    const effectiveDate = getReserveEffectiveDate(reserve);
    const daysUntil = getDaysUntil(effectiveDate, today);
    if (daysUntil === null || daysUntil > 60) {
      continue;
    }

    upcomingItems.push({
      id: `reserve-${reserve.id}`,
      kind: "reserve",
      title: reserve.clientName,
      subtitle: getReserveSubtitle(reserve),
      dueDate: effectiveDate ?? todayKey,
      amount: convertToCop(reserve.amount, reserve.currency, exchangeRateUsdToCop),
      tone: getToneByDays(daysUntil),
    });
  }

  for (const item of hosting) {
    const daysUntil = getDaysUntil(item.renewalDate, today);
    if (daysUntil === null || daysUntil > 60) {
      continue;
    }

    upcomingItems.push({
      id: `hosting-${item.id}`,
      kind: "hosting",
      title: item.clientName,
      subtitle:
        item.paymentStatus === "paid" ? "Renovacion de hosting" : "Cobro de hosting pendiente",
      dueDate: item.renewalDate,
      amount: convertToCop(item.amountCharged, item.currency, exchangeRateUsdToCop),
      tone: getToneByDays(daysUntil),
    });
  }

  upcomingItems.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.amount - a.amount);

  const alerts = [];
  const pendingLeadClients = wonLeads.filter((lead) => (lead.saldoPendiente ?? 0) > 0);
  if (pipelinePending + hostingPending > 0) {
    alerts.push({
      id: "pending-collection",
      tone: "critical" as const,
      title: "Cobros pendientes",
      description: `${pendingLeadClients.length + hosting.filter((item) => item.paymentStatus !== "paid").length} cobro(s) aun no entran a caja.`,
      amount: pipelinePending + hostingPending,
    });
  }

  const expiringDomains = activeReserves.filter((item) => {
    if (item.reserveType !== "domain") {
      return false;
    }

    const daysUntil = getDaysUntil(getReserveEffectiveDate(item), today);
    return daysUntil !== null && daysUntil <= 30;
  });
  if (expiringDomains.length > 0) {
    alerts.push({
      id: "domain-renewal",
      tone: "warning" as const,
      title: "Dominios por revisar",
      description: `${expiringDomains.length} dominio(s) requieren seguimiento en este mes.`,
      dueDate: getReserveEffectiveDate(expiringDomains[0]) ?? null,
    });
  }

  if (!fixedCostsCovered) {
    alerts.push({
      id: "fixed-cost-gap",
      tone: "critical" as const,
      title: "Gastos fijos sin cobertura",
      description: "La caja libre actual no cubre toda la base mensual de operacion.",
      amount: monthlyFixedExpenses,
    });
  }

  if (restrictedMoney > 0) {
    alerts.push({
      id: "restricted-money",
      tone: "info" as const,
      title: "Dinero protegido en bolsillos",
      description: "Este dinero no deberia tratarse como caja libre porque ya tiene destino.",
      amount: restrictedMoney,
    });
  }

  if (lovableReservedMonths < 1) {
    alerts.push({
      id: "lovable-reserve",
      tone: "warning" as const,
      title: "Reserva corta para Lovable",
      description: "La reserva actual no alcanza a cubrir un mes completo de Lovable.",
      amount: reservedLovable,
    });
  }

  if (chatgptReservedMonths < 1) {
    alerts.push({
      id: "chatgpt-reserve",
      tone: "warning" as const,
      title: "Reserva corta para ChatGPT",
      description: "La reserva actual no alcanza a cubrir un mes completo de ChatGPT.",
      amount: reservedChatgpt,
    });
  }

  return {
    freeCash,
    totalCollected,
    pipelineCollected,
    hostingCollected,
    pendingCollection: pipelinePending + hostingPending,
    restrictedMoney,
    reservedDomain,
    reservedHosting,
    reservedLovable,
    reservedChatgpt,
    reservedOperations,
    monthlyFixedExpenses,
    estimatedProfit,
    hostingIncomeMonthly,
    hostingIncomeMonthlyUsd,
    lovableCoverageRatio,
    lovableCoverageGap,
    upcomingCount: upcomingItems.length,
    activeAlertsCount: alerts.filter((item) => item.tone !== "positive").length,
    fixedCostsCovered,
    activeRecurringClients: hosting.filter((item) => item.paymentStatus === "paid").length,
    expensesTrackedCount: expenses.length,
    exchangeRateUsdToCop,
    chatgptMonthlyCost,
    lovableMonthlyCost,
    lovableReservedMonths,
    chatgptReservedMonths,
    alerts,
    upcomingItems: upcomingItems.slice(0, 8),
    statusCounts: [
      { estado: "Por cobrar", count: pendingLeadClients.length + hosting.filter((item) => item.paymentStatus !== "paid").length },
      { estado: "Bolsillos activos", count: activeReserves.length },
      { estado: "Vence pronto", count: upcomingItems.filter((item) => item.tone === "critical" || item.tone === "warning").length },
      { estado: "Alertas", count: alerts.filter((item) => item.tone === "critical" || item.tone === "warning").length },
    ].filter((item) => item.count > 0),
  };
}
