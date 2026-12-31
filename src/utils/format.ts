export const formatNumber = (n: number) => n.toLocaleString('pt-BR');

export const monthName = (date: Date) => date.toLocaleDateString('pt-BR', { month: 'long' });

/** Ex.: "dezembro 28, 2026". */
export const formatDate = (date: Date) => `${monthName(date)} ${date.getDate()}, ${date.getFullYear()}`;
