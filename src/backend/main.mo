import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import Runtime "mo:core/Runtime";
import Array "mo:core/Array";
import Types "types";
import Devices "devices";
import Telemetry "telemetry";
import Customers "customers";

actor {

  // ── Authorization state ───────────────────────────────────────────────────

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // ── Domain state ──────────────────────────────────────────────────────────

  let deviceMap    = Devices.newMap();
  let telemLogs    = Telemetry.newLogs();
  let telemAlerts  = Telemetry.newAlerts();
  let customerList = Customers.newList();

  // ── Auth helpers ──────────────────────────────────────────────────────────

  func requireAdmin(caller : Principal) {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: admin only");
    };
  };

  func requireUser(caller : Principal) {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: must be logged in");
    };
  };

  // Find the customer record linked to this principal (returns null for admins/unlinked)
  func callerCustomer(caller : Principal) : ?Types.Customer {
    let callerText = caller.toText();
    customerList.find(func(c : Types.Customer) : Bool {
      switch (c.principal_id) {
        case (?pid) { pid == callerText };
        case null   { false };
      }
    });
  };

  // ── DEVICE REGISTRY ───────────────────────────────────────────────────────

  public shared ({ caller }) func createDevice(
    imei : Text,
    vehicle_number : Text,
    device_model : Text,
    fuel_capacity_liters : Float,
  ) : async Types.Device {
    requireAdmin(caller);
    Devices.createDevice(deviceMap, imei, vehicle_number, device_model, fuel_capacity_liters);
  };

  public shared ({ caller }) func getDevice(device_id : Text) : async ?Types.Device {
    requireUser(caller);
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return Devices.getDevice(deviceMap, device_id);
    };
    switch (callerCustomer(caller)) {
      case null { null };
      case (?cust) {
        if (cust.device_ids.find<Text>(func(d) { d == device_id }) != null) {
          Devices.getDevice(deviceMap, device_id);
        } else { null };
      };
    };
  };

  public shared ({ caller }) func getAllDevices() : async [Types.Device] {
    requireUser(caller);
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return Devices.getAllDevices(deviceMap);
    };
    switch (callerCustomer(caller)) {
      case null { [] };
      case (?cust) {
        let all = Devices.getAllDevices(deviceMap);
        all.filter<Types.Device>(func(d) {
          cust.device_ids.find<Text>(func(id) { id == d.device_id }) != null
        });
      };
    };
  };

  public shared ({ caller }) func updateCalibration(device_id : Text, points : [(Float, Float)]) : async Bool {
    requireAdmin(caller);
    Devices.updateCalibration(deviceMap, device_id, points);
  };

  public shared ({ caller }) func linkDeviceToCustomer(device_id : Text, customer_id : Text) : async Bool {
    requireAdmin(caller);
    Devices.linkDeviceToCustomer(deviceMap, device_id, customer_id);
  };

  public shared ({ caller }) func deleteDevice(device_id : Text) : async Bool {
    requireAdmin(caller);
    Devices.deleteDevice(deviceMap, device_id);
  };

  public shared ({ caller }) func testInterpolation(device_id : Text, test_voltage : Float) : async ?Float {
    requireAdmin(caller);
    Devices.testInterpolation(deviceMap, device_id, test_voltage);
  };

  public shared ({ caller }) func linearInterpolateFuel(device_id : Text, raw_voltage : Float) : async Float {
    requireUser(caller);
    Devices.linearInterpolateFuel(deviceMap, device_id, raw_voltage);
  };

  // ── TELEMETRY ─────────────────────────────────────────────────────────────

  // No auth — device push endpoint
  public shared func ingestTelemetry(entry : Types.TelemetryEntry) : async () {
    Telemetry.ingestTelemetry(telemLogs, telemAlerts, entry);
  };

  public shared ({ caller }) func getLogsForDevice(device_id : Text, from_time : Int, to_time : Int) : async [Types.TelemetryEntry] {
    requireUser(caller);
    Telemetry.getLogsForDevice(telemLogs, device_id, from_time, to_time);
  };

  public shared ({ caller }) func getLatestTelemetry(device_id : Text) : async ?Types.TelemetryEntry {
    requireUser(caller);
    Telemetry.getLatestTelemetry(telemLogs, device_id);
  };

  public shared ({ caller }) func calculateEngineHours(device_id : Text, from_time : Int, to_time : Int) : async Types.EngineHoursResult {
    requireUser(caller);
    Telemetry.calculateEngineHours(telemLogs, device_id, from_time, to_time);
  };

  public shared ({ caller }) func getTheftAlerts(device_id : ?Text) : async [Types.TheftAlert] {
    requireUser(caller);
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return Telemetry.getTheftAlerts(telemAlerts, device_id);
    };
    switch (callerCustomer(caller)) {
      case null { [] };
      case (?cust) {
        let all = Telemetry.getTheftAlerts(telemAlerts, null);
        all.filter<Types.TheftAlert>(func(a) {
          cust.device_ids.find<Text>(func(id) { id == a.device_id }) != null
        });
      };
    };
  };

  public shared ({ caller }) func markAlertSafe(alert_id : Text) : async Bool {
    requireAdmin(caller);
    Telemetry.markAlertSafe(telemAlerts, alert_id);
  };

  public shared ({ caller }) func deleteAlert(alert_id : Text) : async Bool {
    requireAdmin(caller);
    Telemetry.deleteAlert(telemAlerts, alert_id);
  };

  public shared ({ caller }) func getMovingAverageFuel(device_id : Text, window : Nat) : async Float {
    requireUser(caller);
    Telemetry.getMovingAverageFuel(telemLogs, device_id, window);
  };

  public shared ({ caller }) func getDeviceStatus(device_id : Text) : async Types.DeviceStatusInfo {
    requireUser(caller);
    let status    = Telemetry.getDeviceStatus(telemLogs, telemAlerts, device_id);
    let subStatus = Customers.getSubscriptionStatusForDevice(customerList, device_id);
    { status with subscription_status = subStatus };
  };

  // ── CUSTOMERS ─────────────────────────────────────────────────────────────

  public shared ({ caller }) func createCustomer(name : Text, contact : Text, subscription_expiry : Int) : async Types.Customer {
    requireAdmin(caller);
    Customers.createCustomer(customerList, name, contact, subscription_expiry);
  };

  public shared ({ caller }) func getCustomer(customer_id : Text) : async ?Types.Customer {
    requireUser(caller);
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return Customers.getCustomer(customerList, customer_id);
    };
    switch (callerCustomer(caller)) {
      case null { null };
      case (?cust) {
        if (cust.customer_id == customer_id) { ?cust } else { null };
      };
    };
  };

  public shared ({ caller }) func getAllCustomers() : async [Types.Customer] {
    requireAdmin(caller);
    Customers.getAllCustomers(customerList);
  };

  public shared ({ caller }) func updateSubscription(customer_id : Text, expiry : Int, auto_disable : Bool) : async Bool {
    requireAdmin(caller);
    Customers.updateSubscription(customerList, customer_id, expiry, auto_disable);
  };

  public shared ({ caller }) func addDeviceToCustomer(customer_id : Text, device_id : Text) : async Bool {
    requireAdmin(caller);
    Customers.addDeviceToCustomer(customerList, customer_id, device_id);
  };

  public shared ({ caller }) func removeDeviceFromCustomer(customer_id : Text, device_id : Text) : async Bool {
    requireAdmin(caller);
    Customers.removeDeviceFromCustomer(customerList, customer_id, device_id);
  };

  public shared ({ caller }) func getSubscriptionStatus(customer_id : Text) : async Types.SubscriptionStatus {
    requireUser(caller);
    Customers.getSubscriptionStatus(customerList, customer_id);
  };

  public shared ({ caller }) func linkMyPrincipal(customer_id : Text) : async Bool {
    requireUser(caller);
    Customers.linkPrincipal(customerList, customer_id, caller.toText());
  };

  public shared ({ caller }) func getMyDevices() : async [Types.Device] {
    requireUser(caller);
    switch (callerCustomer(caller)) {
      case null { [] };
      case (?cust) {
        let all = Devices.getAllDevices(deviceMap);
        all.filter<Types.Device>(func(d) {
          cust.device_ids.find<Text>(func(id) { id == d.device_id }) != null
        });
      };
    };
  };

  public shared ({ caller }) func deleteCustomer(customer_id : Text) : async Bool {
    requireAdmin(caller);
    Customers.deleteCustomer(customerList, customer_id);
  };

  // ── ADMIN BULK QUERIES ────────────────────────────────────────────────────

  public shared ({ caller }) func getDeviceStatusAll() : async [Types.DeviceStatusInfo] {
    requireAdmin(caller);
    let allDevices = Devices.getAllDevices(deviceMap);
    var results : [Types.DeviceStatusInfo] = [];
    for (device in allDevices.values()) {
      let status    = Telemetry.getDeviceStatus(telemLogs, telemAlerts, device.device_id);
      let subStatus = Customers.getSubscriptionStatusForDevice(customerList, device.device_id);
      let enriched : Types.DeviceStatusInfo = { status with subscription_status = subStatus };
      results := results.concat([enriched]);
    };
    results;
  };

};
