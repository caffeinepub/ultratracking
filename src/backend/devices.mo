import Types "types";
import Map "mo:core/Map";
import Time "mo:core/Time";
import Array "mo:core/Array";

module {

  public type DeviceMap = Map.Map<Text, Types.Device>;

  public func newMap() : DeviceMap { Map.empty<Text, Types.Device>() };

  // ── 1. createDevice ─────────────────────────────────────────────────────────

  public func createDevice(
    devices : DeviceMap,
    imei : Text,
    vehicle_number : Text,
    device_model : Text,
    fuel_capacity_liters : Float,
  ) : Types.Device {
    let now = Time.now();
    let device_id = now.toText();
    let device : Types.Device = {
      device_id;
      imei;
      vehicle_number;
      device_model;
      fuel_capacity_liters;
      calibration_data = [];
      created_at = now;
      customer_id = null;
    };
    devices.add(device_id, device);
    device;
  };

  // ── 2. getDevice ────────────────────────────────────────────────────────────

  public func getDevice(devices : DeviceMap, device_id : Text) : ?Types.Device {
    devices.get(device_id);
  };

  // ── 3. getAllDevices ─────────────────────────────────────────────────────────

  public func getAllDevices(devices : DeviceMap) : [Types.Device] {
    devices.values().toArray();
  };

  // ── 4. updateCalibration ────────────────────────────────────────────────────

  public func updateCalibration(devices : DeviceMap, device_id : Text, points : [(Float, Float)]) : Bool {
    if (points.size() < 2) return false;
    var i = 1;
    var valid = true;
    while (i < points.size()) {
      let (v0, _) = points[i - 1];
      let (v1, _) = points[i];
      if (v1 <= v0) { valid := false };
      i += 1;
    };
    if (not valid) return false;

    switch (devices.get(device_id)) {
      case null false;
      case (?dev) {
        devices.add(device_id, { dev with calibration_data = points });
        true;
      };
    };
  };

  // ── 5. linkDeviceToCustomer ──────────────────────────────────────────────────

  public func linkDeviceToCustomer(devices : DeviceMap, device_id : Text, customer_id : Text) : Bool {
    switch (devices.get(device_id)) {
      case null false;
      case (?dev) {
        devices.add(device_id, { dev with customer_id = ?customer_id });
        true;
      };
    };
  };

  // ── 6. unlinkDevice ─────────────────────────────────────────────────────────

  public func unlinkDevice(devices : DeviceMap, device_id : Text) : Bool {
    switch (devices.get(device_id)) {
      case null false;
      case (?dev) {
        devices.add(device_id, { dev with customer_id = null });
        true;
      };
    };
  };

  // ── 7. linearInterpolateFuel ─────────────────────────────────────────────────

  public func linearInterpolateFuel(devices : DeviceMap, device_id : Text, raw_voltage : Float) : Float {
    switch (devices.get(device_id)) {
      case null 0.0;
      case (?dev) {
        let pts = dev.calibration_data;
        if (pts.size() == 0) return 0.0;

        let (vMin, lMin) = pts[0];
        let (vMax, lMax) = pts[pts.size() - 1];

        if (raw_voltage <= vMin) return lMin;
        if (raw_voltage >= vMax) return lMax;

        var idx = 1;
        while (idx < pts.size()) {
          let (v1, l1) = pts[idx];
          if (raw_voltage <= v1) {
            let (v0, l0) = pts[idx - 1];
            return l0 + (raw_voltage - v0) * (l1 - l0) / (v1 - v0);
          };
          idx += 1;
        };
        lMax;
      };
    };
  };

  // ── 8. testInterpolation ────────────────────────────────────────────────────

  public func testInterpolation(devices : DeviceMap, device_id : Text, test_voltage : Float) : ?Float {
    switch (devices.get(device_id)) {
      case null null;
      case (?dev) {
        let pts = dev.calibration_data;
        if (pts.size() == 0) return null;

        let (vMin, lMin) = pts[0];
        let (vMax, lMax) = pts[pts.size() - 1];

        if (test_voltage <= vMin) return ?lMin;
        if (test_voltage >= vMax) return ?lMax;

        var idx = 1;
        while (idx < pts.size()) {
          let (v1, l1) = pts[idx];
          if (test_voltage <= v1) {
            let (v0, l0) = pts[idx - 1];
            return ?(l0 + (test_voltage - v0) * (l1 - l0) / (v1 - v0));
          };
          idx += 1;
        };
        ?lMax;
      };
    };
  };

  // ── 9. deleteDevice ─────────────────────────────────────────────────────────

  public func deleteDevice(devices : DeviceMap, device_id : Text) : Bool {
    switch (devices.get(device_id)) {
      case null false;
      case (?_) {
        devices.remove(device_id);
        true;
      };
    };
  };

};
