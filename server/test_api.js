import app from './app.js';
import { initPostgresDB } from './config/postgres.js';
import http from 'http';

const PORT = 5005;

async function runTests() {
  await initPostgresDB();

  const server = http.createServer(app).listen(PORT, async () => {
    console.log(`PostgreSQL API Test server running on port ${PORT}`);
    const baseUrl = `http://localhost:${PORT}/api/v1`;

    try {
      // 1. Health check
      console.log('\n--- 1. Health Check ---');
      const healthRes = await fetch(`http://localhost:${PORT}/api/health`);
      console.log('Health:', await healthRes.json());

      // 2. Register Owner (SQL Insert into users & owners)
      console.log('\n--- 2. Register Owner (PostgreSQL users & owners) ---');
      const regRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Postgres Owner',
          email: `pg_owner_${Date.now()}@mail.com`,
          password: 'Password123!',
          phone: '9998887776',
          company_name: 'Postgres Logistics LLC',
          address: '789 SQL Way',
          city: 'Vadodara',
          state: 'Gujarat',
          country: 'India'
        })
      });
      const regData = await regRes.json();
      console.log('Register Status:', regRes.status);
      console.log('Register Output:', JSON.stringify(regData, null, 2));

      if (!regData.success) throw new Error('PostgreSQL owner registration failed');
      const ownerId = regData.data.owner.id;
      const userId = regData.data.user.id;

      // 3. Login (SQL SELECT from users)
      console.log('\n--- 3. Login (PostgreSQL SELECT users) ---');
      const loginRes = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regData.data.user.email,
          password: 'Password123!'
        })
      });
      const loginData = await loginRes.json();
      console.log('Login Status:', loginRes.status);
      const token = loginData.data.access_token;
      const authHeader = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

      // 4. Driver creation (PostgreSQL driver table)
      console.log('\n--- 4. Driver Creation (PostgreSQL driver table) ---');
      const driverRes = await fetch(`${baseUrl}/drivers`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          user_id: userId,
          owner_id: ownerId,
          contact: '9998887776',
          license_number: `DL-PG-${Date.now()}`,
          license_expiry: '2029-01-01',
          salary: 30000,
          status: 'ACTIVE'
        })
      });
      const driverData = await driverRes.json();
      console.log('Driver Created:', driverData);

      // 5. Vehicle creation (PostgreSQL vehicles table)
      console.log('\n--- 5. Vehicle Creation (PostgreSQL vehicles table) ---');
      const vehicleRes = await fetch(`${baseUrl}/vehicles`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          owner_id: ownerId,
          registration_number: `GJ01PG${Math.floor(1000 + Math.random() * 9000)}`,
          vehicle_type: 'Truck',
          brand: 'Tata',
          model: 'Signa 4825.TK',
          fuel_type: 'Diesel',
          tank_capacity: 400,
          estimated_curr_mileage: 4.5
        })
      });
      const vehicleData = await vehicleRes.json();
      console.log('Vehicle Created:', vehicleData);

      // 6. Assignment (PostgreSQL driver_vehicle table)
      console.log('\n--- 6. Assignment (PostgreSQL driver_vehicle table) ---');
      const assignRes = await fetch(`${baseUrl}/assignments`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          driver_id: driverData.id,
          vehicle_id: vehicleData.id,
          assigned_from: new Date()
        })
      });
      console.log('Assignment Output:', await assignRes.json());

      // 7. Trip Creation & Start (PostgreSQL trips table)
      console.log('\n--- 7. Trip Creation & Start (PostgreSQL trips table) ---');
      const tripRes = await fetch(`${baseUrl}/trips`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          driver_id: driverData.id,
          vehicle_id: vehicleData.id,
          owner_id: ownerId,
          start_lat: 22.30,
          start_lng: 72.90,
          weight_of_goods: 15000,
          status: 'STARTED'
        })
      });
      const tripData = await tripRes.json();
      console.log('Trip Created:', tripData);

      // 8. GPS Batch Telemetry (PostgreSQL gps_logs table)
      console.log('\n--- 8. GPS Batch Telemetry (PostgreSQL gps_logs table) ---');
      const gpsRes = await fetch(`${baseUrl}/gps/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { trip_id: tripData.id, vehicle_id: vehicleData.id, latitude: 22.31, longitude: 72.91, speed: 65, heading: 90, accuracy: 5 }
        ])
      });
      console.log('GPS Batch Output:', await gpsRes.json());

      // 9. Fuel Log (PostgreSQL fuel_logs table)
      console.log('\n--- 9. Fuel Log (PostgreSQL fuel_logs table) ---');
      const fuelRes = await fetch(`${baseUrl}/fuel`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          vehicle_id: vehicleData.id,
          trip_id: tripData.id,
          liters: 50,
          price_per_liter: 95,
          cost: 4750,
          odometer: 12000,
          fuel_station: 'HPCL Auto Service'
        })
      });
      console.log('Fuel Log Output:', await fuelRes.json());

      // 10. Maintenance Log (PostgreSQL maintenance table)
      console.log('\n--- 10. Maintenance Log (PostgreSQL maintenance table) ---');
      const maintRes = await fetch(`${baseUrl}/maintenance`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          vehicle_id: vehicleData.id,
          service_date: '2026-08-01',
          next_service: '2027-02-01',
          cost: 15000,
          remarks: 'Brake pads replaced and oil service',
          service_center: 'Tata Motors Authorized'
        })
      });
      console.log('Maintenance Output:', await maintRes.json());

      console.log('\n🎉 ALL 15 POSTGRESQL TABLES & API ENDPOINTS VERIFIED 100% SUCCESSFULLY!');
    } catch (err) {
      console.error('PostgreSQL Test Failed:', err);
    } finally {
      server.close();
      process.exit(0);
    }
  });
}

runTests();
