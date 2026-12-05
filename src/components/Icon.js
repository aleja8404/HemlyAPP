import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
    ArrowLeft, ArrowRight, Award, Banknote, Bell, BookOpen, Building, Calendar, CalendarCheck,
    Camera, Check, ChevronDown, ChevronRight, CircleCheck, CircleExclamationPoint, CircleQuestionMark,
    CircleUser, CircleX, Clock, CloudOff, CreditCard, Download, EllipsisVertical, Eye, EyeOff,
    FileText, FolderOpen, Heart, HeartHandshake, House, Image, Images, Info, KeyRound, List,
    LocateFixed, Lock, LogOut, Mail, Map, MapPin, MessageCircle, MessageCircleMore, MessagesSquare,
    Navigation, Pencil, Phone, Plus, Receipt, RefreshCw, Ruler, Scissors, Search, Send, Settings,
    Share2, ShieldCheck, Shirt, SlidersHorizontal, Sparkles, Star, Store, Tags, Trash, TrendingUp,
    User, UserPlus, Users, VenusAndMars, Wallet, X, PersonStanding,
} from 'lucide-react-native';

// Traduce los nombres de Ionicons que ya usa la app a íconos Lucide outline
// (trazo uniforme de 1.75). Así cada pantalla solo cambia su import.
const MAP = {
    'arrow-back': ArrowLeft,
    'arrow-forward': ArrowRight,
    add: Plus,
    alert: CircleExclamationPoint,
    'alert-circle': CircleExclamationPoint,
    bag: Shirt,
    'bag-handle': Shirt,
    body: PersonStanding,
    'book': BookOpen,
    business: Building,
    calendar: Calendar,
    'calendar-check': CalendarCheck,
    call: Phone,
    camera: Camera,
    card: Wallet,
    cash: Banknote,
    chatbubble: MessageCircle,
    'chatbubble-ellipses': MessageCircleMore,
    chatbubbles: MessagesSquare,
    checkmark: Check,
    'checkmark-circle': CircleCheck,
    'chevron-down': ChevronDown,
    'chevron-forward': ChevronRight,
    close: X,
    'close-circle': CircleX,
    'cloud-offline': CloudOff,
    create: Pencil,
    cut: Scissors,
    'content-cut': Scissors,
    'document-text': FileText,
    download: Download,
    'ellipsis-vertical': EllipsisVertical,
    eye: Eye,
    'eye-off': EyeOff,
    'folder-open': FolderOpen,
    heart: Heart,
    'account-heart': HeartHandshake,
    'help-circle': CircleQuestionMark,
    home: House,
    image: Image,
    images: Images,
    'information-circle': Info,
    'key': KeyRound,
    list: List,
    locate: LocateFixed,
    location: MapPin,
    'lock-closed': Lock,
    'log-out': LogOut,
    mail: Mail,
    'male-female': VenusAndMars,
    map: Map,
    navigate: Navigation,
    'navigate-circle': Navigation,
    notifications: Bell,
    'paper-plane': Send,
    people: Users,
    person: User,
    'person-add': UserPlus,
    'person-circle': CircleUser,
    pricetags: Tags,
    receipt: Receipt,
    refresh: RefreshCw,
    resize: Ruler,
    ribbon: Award,
    search: Search,
    send: Send,
    settings: Settings,
    share: Share2,
    'shield-checkmark': ShieldCheck,
    shirt: Shirt,
    options: SlidersHorizontal,
    sparkles: Sparkles,
    star: Star,
    storefront: Store,
    'time': Clock,
    trash: Trash,
    'trending-up': TrendingUp,
    wallet: Wallet,
    ruler: Ruler,
    scissors: Scissors,
};

const normalize = (name = '') => name.replace(/-(outline|sharp)$/, '');

/**
 * <Icon name="calendar-outline" size={20} color={...} />
 * Acepta los mismos nombres de Ionicons. Los logos de marca (WhatsApp, Google)
 * no existen en Lucide y se siguen dibujando con Ionicons.
 */
export default function Icon({ name, size = 22, color = '#0E1A4F', strokeWidth = 1.75, style, ...rest }) {
    const Cmp = MAP[normalize(name)];
    if (!Cmp) {
        return <Ionicons name={name} size={size} color={color} style={style} {...rest} />;
    }
    return <Cmp size={size} color={color} strokeWidth={strokeWidth} style={style} {...rest} />;
}

// Para reemplazar `import { Ionicons } from '@expo/vector-icons'` sin tocar el JSX.
export { Icon as Ionicons };
