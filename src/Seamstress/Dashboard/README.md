# Dashboard de Modista

Esta carpeta contiene todos los componentes y servicios relacionados con la dashboard principal para las modistas.

## Estructura

```
Dashboard/
├── DashboardScreen.js          # Pantalla principal de la dashboard
├── components/                 # Componentes reutilizables
│   ├── StatCard.js           # Tarjeta de estadísticas con gradientes
│   ├── ChartCard.js          # Componente para gráficos (línea, barra, pastel, progreso)
│   └── RecentActivity.js     # Actividad reciente (clientes y entregas)
├── services/                  # Servicios de datos
│   └── dashboardService.js   # Servicio para obtener datos de la dashboard
├── index.js                  # Exportaciones principales
└── README.md                 # Esta documentación
```

## Características

### 📊 Estadísticas Principales
- **Clientes Totales**: Muestra el número total de clientes con indicador de crecimiento
- **Ingresos**: Visualización de ingresos por período con tendencias
- **Proyectos Activos**: Seguimiento de proyectos activos y pendientes
- **Tasa de Pago**: Porcentaje de pagos realizados a tiempo

### 📈 Gráficos Interactivos
- **Gráfico de Líneas**: Evolución de ingresos en el tiempo
- **Gráfico de Pastel**: Distribución del estado de pagos
- **Selector de Período**: Filtros por semana, mes o año

### 🔄 Actividad Reciente
- **Clientes Nuevos**: Lista de clientes recién registrados
- **Próximas Entregas**: Proyectos con fechas límite próximas
- **Indicadores de Estado**: Badges de color para estados diferentes

## Componentes

### StatCard
Componente reutilizable para mostrar estadísticas con:
- Gradientes de color personalizables
- Indicadores de tendencia (crecimiento/decrecimiento)
- Tamaños ajustables (small, medium, large)

```javascript
<StatCard
    title="Clientes Totales"
    value={45}
    subtitle="8 nuevos este mes"
    icon="people"
    color={Colors.primary}
    trend={12}
    size="medium"
/>
```

### ChartCard
Componente universal para diferentes tipos de gráficos:
- `line`: Gráfico de líneas con curvas bezier
- `bar`: Gráfico de barras
- `pie`: Gráfico de pastel
- `progress`: Gráfico de progreso

```javascript
<ChartCard
    title="Ingresos"
    type="line"
    data={revenueData}
    height={220}
/>
```

### RecentActivity
Muestra actividad reciente con:
- Lista de clientes nuevos
- Próximas fechas límite
- Navegación a detalles

## Servicios

### dashboardService.js
Proporciona funciones para obtener datos:
- `getDashboardData(period)`: Datos principales por período
- `getRecentClients()`: Clientes recientes
- `getUpcomingDeadlines()`: Próximas entregas
- `getFinancialSummary()`: Resumen financiero

## Personalización

### Colores
Los colores se definen en `../../constants/Colors.js`:
- `primary`: Color principal para elementos importantes
- `secondary`: Color secundario para acentos
- `success`: Verde para estados positivos
- `warning`: Amarillo para advertencias
- `error`: Rojo para estados críticos

### Datos
Los datos actualmente son simulados. Para integrar con una API real:
1. Modificar las funciones en `dashboardService.js`
2. Reemplazar los datos simulados con llamadas API
3. Manejar estados de carga y error apropiadamente

## Navegación
La dashboard se integra con el sistema de navegación principal:
- `Clients`: Navegación a pantalla de clientes
- `Payments`: Navegación a pantalla de pagos
- `Patterns`: Navegación a pantalla de moldes
- `Measurements`: Navegación a pantalla de medidas

## Dependencias
- `react-native-chart-kit`: Para gráficos
- `expo-linear-gradient`: Para gradientes en tarjetas
- `@expo/vector-icons`: Para iconos

## Notas
- La dashboard es totalmente responsive
- Incluye indicadores de carga
- Maneja estados vacíos gracefully
- Soporta diferentes períodos de tiempo
- Los componentes son reutilizables en otras partes de la app
