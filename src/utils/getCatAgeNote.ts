import { differenceInMonths, differenceInYears } from 'date-fns';

export default function getCatAgeNote(birthDate: string | Date) {
    const now = new Date();
    const months = differenceInMonths(now, birthDate);
    const years = differenceInYears(now, birthDate);
    const remainingMonths = months - years * 12;
    if (years < 1) return `${months} мес.`;
    return remainingMonths > 0 ? `${years} г. ${remainingMonths} мес.` : `${years} г.`;
}
