require('dotenv').config();
const app = require('./src/app');
const AgendamientoModel = require('./src/models/agendamiento.model');

const PORT = process.env.PORT || 3000;
const APPOINTMENT_STATUS_SYNC_INTERVAL_MS = 15_000;
let syncingAppointmentStatuses = false;

async function syncAppointmentStatuses() {
  if (syncingAppointmentStatuses) return;
  syncingAppointmentStatuses = true;
  try {
    await AgendamientoModel.syncTimeBasedStatuses();
  } catch (error) {
    console.error('No se pudieron sincronizar los estados de las citas.', error);
  } finally {
    syncingAppointmentStatuses = false;
  }
}

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  syncAppointmentStatuses();
  const statusSyncTimer = setInterval(syncAppointmentStatuses, APPOINTMENT_STATUS_SYNC_INTERVAL_MS);
  statusSyncTimer.unref();
});
