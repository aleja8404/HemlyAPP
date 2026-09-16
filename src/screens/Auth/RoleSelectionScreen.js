import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Easing,
    Image,
    StatusBar,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    Ionicons,
    MaterialCommunityIcons,
} from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';


// ============================================================
// PALETA HEMLY
// ============================================================

const Colors = {
    primary: '#273444',
    primarySoft: '#5B6573',

    background: '#F9F8FA',
    white: '#FFFFFF',

    pink: '#D96B8A',
    pinkDark: '#C85676',
    pinkLight: '#FBECEF',

    blue: '#5B86C5',
    blueDark: '#4B74AE',
    blueLight: '#EDF3FC',

    textPrimary: '#273444',
    textSecondary: '#727B87',
    textLight: '#A0A7B0',

    border: '#EEECEF',

    shadow: 'rgba(39, 52, 68, 0.10)',
};


// ============================================================
// ROLE SELECTION
// ============================================================

const RoleSelectionScreen = ({ navigation }) => {

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(18)).current;

    const { width, height } = useWindowDimensions();

    const isSmallDevice = height < 700;
    const isLargeDevice = width >= 430;


    // ========================================================
    // ANIMATION
    // ========================================================

    useEffect(() => {

        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 650,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),

            Animated.timing(translateY, {
                toValue: 0,
                duration: 650,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),

        ]).start();

    }, []);


    // ========================================================
    // SELECT ROLE
    // ========================================================

    const selectRole = (role) => {
        navigation.navigate('Login', { role });
    };


    // ========================================================
    // RESPONSIVE VALUES
    // ========================================================

    const horizontalPadding = isLargeDevice ? 36 : 24;

    const logoSize = isSmallDevice
        ? 42
        : isLargeDevice
            ? 116
            : 104;


    return (
        <>
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#FFFFFF"
            />

            <View
                style={[
                    styles.gradient,
                    { backgroundColor: '#FFFFFF' }
                ]}
            >

                <SafeAreaView
                    style={[
                        styles.container,
                        {
                            paddingHorizontal: horizontalPadding,
                            backgroundColor: '#FFFFFF',
                        },
                    ]}
                >

                    <View style={styles.mainBody}>
                        {/* ==================================================
                            HEADER
                        ================================================== */}

                        <View
                            style={styles.header}
                        >

                            {/* LOGO */}

                            <View
                                style={[
                                    styles.logoContainer,
                                    {
                                        width: logoSize,
                                        height: logoSize,
                                        borderRadius: logoSize / 2,
                                    },
                                ]}
                            >

                                <Image
                                    source={require('../../../assets/icon.png')}
                                    style={[
                                        styles.logo,
                                        {
                                            width: logoSize - 14,
                                            height: logoSize - 14,
                                            borderRadius: (logoSize - 14) / 2,
                                        },
                                    ]}
                                    resizeMode="contain"
                                />

                            </View>



                            {/* DECORATIVE LINE */}

                            <View style={styles.decorativeLine}>

                                <LinearGradient
                                    colors={[
                                        Colors.pinkLight,
                                        Colors.pink,
                                        Colors.pinkLight,
                                    ]}
                                    style={styles.gradientLine}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                />

                            </View>

                        </View>


                        {/* ==================================================
                            CONTENT
                        ================================================== */}

                        <View
                            style={styles.content}
                        >

                            <View style={styles.titleContainer}>

                                <Text style={styles.question}>
                                    ¿Cómo deseas usar Hemly?
                                </Text>

                                <Text style={styles.questionSubtitle}>
                                    Selecciona una opción para comenzar
                                </Text>

                            </View>


                            {/* ==================================================
                                ROLE CARDS
                            ================================================== */}

                            <View style={styles.cardsContainer}>


                                {/* ==================================================
                                    MODISTA
                                ================================================== */}

                                <TouchableOpacity
                                    activeOpacity={0.88}
                                    style={[
                                        styles.card,
                                        styles.seamstressCard,
                                    ]}
                                    onPress={() => selectRole('seamstress')}
                                >

                                    <LinearGradient
                                        colors={[
                                            '#FFFFFF',
                                            '#FFF9FA',
                                        ]}
                                        style={styles.cardGradient}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                    >

                                        {/* ICON */}

                                        <View
                                            style={[
                                                styles.iconContainer,
                                                styles.seamstressIcon,
                                            ]}
                                        >

                                            <MaterialCommunityIcons
                                                name="needle"
                                                size={31}
                                                color={Colors.pink}
                                            />

                                        </View>


                                        {/* TEXT */}

                                        <View style={styles.cardContent}>

                                            <Text style={styles.roleTitle}>
                                                Soy Modista
                                            </Text>

                                            <Text style={styles.roleDesc}>
                                                Gestiona tus clientes, medidas,
                                                diseños y pedidos.
                                            </Text>

                                        </View>


                                        {/* ARROW */}

                                        <View
                                            style={[
                                                styles.arrowContainer,
                                                styles.pinkArrow,
                                            ]}
                                        >

                                            <Ionicons
                                                name="arrow-forward"
                                                size={18}
                                                color={Colors.pink}
                                            />

                                        </View>

                                    </LinearGradient>

                                </TouchableOpacity>


                                {/* ==================================================
                                    CLIENTE
                                ================================================== */}

                                <TouchableOpacity
                                    activeOpacity={0.88}
                                    style={[
                                        styles.card,
                                        styles.customerCard,
                                    ]}
                                    onPress={() => selectRole('customer')}
                                >

                                    <LinearGradient
                                        colors={[
                                            '#FFFFFF',
                                            '#F9FBFF',
                                        ]}
                                        style={styles.cardGradient}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                    >

                                        {/* ICON */}

                                        <View
                                            style={[
                                                styles.iconContainer,
                                                styles.customerIcon,
                                            ]}
                                        >

                                            <MaterialCommunityIcons
                                                name="account-heart-outline"
                                                size={31}
                                                color={Colors.blue}
                                            />

                                        </View>


                                        {/* TEXT */}

                                        <View style={styles.cardContent}>

                                            <Text style={styles.roleTitle}>
                                                Soy Cliente
                                            </Text>

                                            <Text style={styles.roleDesc}>
                                                Encuentra modistas, solicita
                                                prendas y sigue tus pedidos.
                                            </Text>

                                        </View>


                                        {/* ARROW */}

                                        <View
                                            style={[
                                                styles.arrowContainer,
                                                styles.blueArrow,
                                            ]}
                                        >

                                            <Ionicons
                                                name="arrow-forward"
                                                size={18}
                                                color={Colors.blue}
                                            />

                                        </View>

                                    </LinearGradient>

                                </TouchableOpacity>

                            </View>


                            {/* ==================================================
                                INFORMATION
                            ================================================== */}

                            <View style={styles.infoContainer}>

                                <Ionicons
                                    name="shield-checkmark-outline"
                                    size={17}
                                    color={Colors.textLight}
                                />

                                <Text style={styles.infoText}>
                                    Tu experiencia estará adaptada a tu perfil
                                </Text>

                            </View>

                        </View>
                    </View>


                    {/* ==================================================
                        FOOTER
                    ================================================== */}

                    <View
                        style={styles.footerContainer}
                    >

                        <View style={styles.footerLine} />

                        <Text style={styles.footer}>
                            © 2026 Hemly
                        </Text>

                    </View>

                </SafeAreaView>

            </View>
        </>
    );
};


// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({

    // ========================================================
    // GENERAL
    // ========================================================

    gradient: {
        flex: 1,
    },

    container: {
        flex: 1,
        paddingTop: 16,
        paddingBottom: 16,
        justifyContent: 'space-between',
    },

    mainBody: {
        width: '100%',
        alignItems: 'center',
        marginTop: 10,
    },


    // ========================================================
    // HEADER
    // ========================================================

    header: {
        alignItems: 'center',
        marginBottom: 14,
    },

    logoContainer: {
        justifyContent: 'center',
        alignItems: 'center',

        backgroundColor: Colors.white,

        shadowColor: Colors.shadow,
        shadowOffset: {
            width: 0,
            height: 7,
        },
        shadowOpacity: 1,
        shadowRadius: 18,

        elevation: 5,

        borderWidth: 1,
        borderColor: '#F0EEF0',

        marginBottom: 12,
    },

    logo: {
        backgroundColor: Colors.white,
    },

    brandName: {
        fontSize: 27,
        fontWeight: '700',

        color: Colors.primary,

        letterSpacing: 0.4,
    },

    brandAccent: {
        color: Colors.pink,
    },

    subtitle: {
        fontSize: 12.5,

        color: Colors.textLight,

        marginTop: 4,

        letterSpacing: 0.7,
    },

    decorativeLine: {
        width: 52,
        height: 3,

        marginTop: 8,

        borderRadius: 10,

        overflow: 'hidden',
    },

    gradientLine: {
        flex: 1,
    },


    // ========================================================
    // CONTENT
    // ========================================================

    content: {
        width: '100%',
        paddingVertical: 4,
    },

    titleContainer: {
        alignItems: 'center',

        marginBottom: 16,
    },

    question: {
        fontSize: 20,

        fontWeight: '700',

        color: Colors.textPrimary,

        textAlign: 'center',

        letterSpacing: -0.2,
    },

    questionSubtitle: {
        fontSize: 13,

        color: Colors.textSecondary,

        textAlign: 'center',

        marginTop: 7,

        letterSpacing: 0.1,
    },


    // ========================================================
    // CARDS
    // ========================================================

    cardsContainer: {
        width: '100%',
    },

    card: {
        width: '100%',

        borderRadius: 22,

        marginBottom: 17,

        overflow: 'hidden',

        borderWidth: 1,

        shadowColor: Colors.shadow,

        shadowOffset: {
            width: 0,
            height: 6,
        },

        shadowOpacity: 1,

        shadowRadius: 16,

        elevation: 4,
    },

    seamstressCard: {
        borderColor: '#F4DDE3',
    },

    customerCard: {
        borderColor: '#DFE8F6',
    },

    cardGradient: {
        minHeight: 108,

        paddingVertical: 18,
        paddingHorizontal: 17,

        flexDirection: 'row',

        alignItems: 'center',
    },


    // ========================================================
    // ICONS
    // ========================================================

    iconContainer: {
        width: 62,
        height: 62,

        borderRadius: 20,

        justifyContent: 'center',
        alignItems: 'center',

        marginRight: 16,

        borderWidth: 1,
    },

    seamstressIcon: {
        backgroundColor: Colors.pinkLight,

        borderColor: '#F5D7DF',
    },

    customerIcon: {
        backgroundColor: Colors.blueLight,

        borderColor: '#DCE7F6',
    },


    // ========================================================
    // CARD CONTENT
    // ========================================================

    cardContent: {
        flex: 1,

        paddingRight: 8,
    },

    roleTitle: {
        fontSize: 17,

        fontWeight: '700',

        color: Colors.textPrimary,

        marginBottom: 6,

        letterSpacing: 0.1,
    },

    roleDesc: {
        fontSize: 12.5,

        lineHeight: 18,

        color: Colors.textSecondary,

        paddingRight: 2,
    },


    // ========================================================
    // ARROW
    // ========================================================

    arrowContainer: {
        width: 34,
        height: 34,

        borderRadius: 17,

        justifyContent: 'center',
        alignItems: 'center',

        marginLeft: 5,
    },

    pinkArrow: {
        backgroundColor: Colors.pinkLight,
    },

    blueArrow: {
        backgroundColor: Colors.blueLight,
    },


    // ========================================================
    // INFORMATION
    // ========================================================

    infoContainer: {
        flexDirection: 'row',

        alignItems: 'center',

        justifyContent: 'center',

        alignSelf: 'center',

        paddingHorizontal: 15,

        paddingVertical: 9,

        marginTop: 4,

        borderRadius: 20,

        backgroundColor: 'rgba(255,255,255,0.72)',

        borderWidth: 1,

        borderColor: '#F0EEF1',
    },

    infoText: {
        fontSize: 11,

        color: Colors.textLight,

        marginLeft: 6,

        letterSpacing: 0.15,

        textAlign: 'center',
    },


    // ========================================================
    // FOOTER
    // ========================================================

    footerContainer: {
        alignItems: 'center',

        paddingBottom: 2,
    },

    footerLine: {
        width: 30,
        height: 1,

        backgroundColor: '#E6E3E7',

        marginBottom: 8,
    },

    footer: {
        fontSize: 10.5,

        color: Colors.textLight,

        letterSpacing: 0.6,

        opacity: 0.7,
    },

});


export default RoleSelectionScreen;