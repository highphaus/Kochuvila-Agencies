import {
  Refrigerator,
  Tv,
  WashingMachine,
  AirVent,
  CookingPot,
  Droplets,
  Armchair,
  Sofa,
  BedDouble,
  Award,
  type LucideIcon,
} from 'lucide-react';

export interface NavCategoryItem {
  name: string;
  href: string;
  image: string;
  fit: 'contain' | 'cover';
  icon: LucideIcon;
}

export const NAV_CATEGORIES: NavCategoryItem[] = [
  {
    name: 'Refrigerators',
    href: '/appliances/refrigerators',
    image: '/products/LG/Refrigerator/lg-side-by-side-black.avif',
    fit: 'contain',
    icon: Refrigerator,
  },
  {
    name: 'Televisions',
    href: '/appliances/televisions',
    image: '/products/Samsung/Television/imgi_45_in-oled-s95h-qa55s95hxulxl-thumb-551462223.png',
    fit: 'contain',
    icon: Tv,
  },
  {
    name: 'Washing Machines',
    href: '/appliances/washing-machines',
    image: '/products/Samsung/Washing Machine/imgi_41_in-ww8400d-ww12db8b54gstl-thumb-543876715.png',
    fit: 'contain',
    icon: WashingMachine,
  },
  {
    name: 'Air Conditioners',
    href: '/appliances/air-conditioners',
    image: '/Category for smaller device/8903287212253-ci245pl43sgn3.avif',
    fit: 'contain',
    icon: AirVent,
  },
  {
    name: 'Kitchen',
    href: '/appliances/kitchen-appliances',
    image: '/banners/Laptop/KITCHEN FINAL.jpg',
    fit: 'cover',
    icon: CookingPot,
  },
  {
    name: 'Water Heaters',
    href: '/products?search=water%20heater',
    image: '/Category for smaller device/water heater.webp',
    fit: 'contain',
    icon: Droplets,
  },
  {
    name: 'Furniture',
    href: '/furniture',
    image: '/Category for smaller device/Furnitues.avif',
    fit: 'cover',
    icon: Armchair,
  },
  {
    name: 'Sofas',
    href: '/furniture/sofas',
    image: '/Category for smaller device/sofa.avif',
    fit: 'cover',
    icon: Sofa,
  },
  {
    name: 'Beds & Mattresses',
    href: '/furniture/beds',
    image: '/Category for smaller device/Beds or matttresses.webp',
    fit: 'cover',
    icon: BedDouble,
  },
  {
    name: 'Brands',
    href: '/brands',
    image: '/Logo/kochuvila-logo.png',
    fit: 'contain',
    icon: Award,
  },
];
