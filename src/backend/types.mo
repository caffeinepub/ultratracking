module {

  // Shared cross-cutting types

  public type CalibrationPoint = {
    voltage : Float;
    liters : Float;
  };

  public type Device = {
    device_id : Text;
    imei : Text;
    vehicle_number : Text;
    device_model : Text;
    fuel_capacity_liters : Float;
    calibration_data : [(Float, Float)]; // (voltage, liters) sorted by voltage ascending
    created_at : Int;                    // nanoseconds since epoch
    customer_id : ?Text;                 // nullable, linked customer
  };

  public type TelemetryEntry = {
    time : Int;              // nanoseconds since epoch
    device_id : Text;
    latitude : Float;
    longitude : Float;
    speed : Float;
    ignition_status : Bool;
    fuel_level_raw : Float;  // raw voltage reading
    fuel_liters : Float;     // calibrated liters
  };

  public type TheftAlert = {
    alert_id : Text;
    device_id : Text;
    detected_at : Int;
    fuel_before : Float;
    fuel_after : Float;
    drop_percent : Float;
    time_window_seconds : Float;
    is_safe : Bool;          // admin-marked as safe
  };

  public type Customer = {
    customer_id : Text;
    name : Text;
    contact : Text;
    subscription_expiry : Int;  // nanoseconds since epoch
    auto_disable : Bool;
    device_ids : [Text];
    principal_id : ?Text;       // linked Internet Identity principal
  };

  public type EngineHoursResult = {
    device_id : Text;
    total_hours : Float;
    date_range_start : Int;
    date_range_end : Int;
  };

  public type SubscriptionStatus = {
    #Active;
    #Expired;
    #Disabled;
  };

  public type DeviceStatusInfo = {
    device_id : Text;
    last_telemetry : ?TelemetryEntry;
    engine_hours_today : Float;
    has_theft_alert : Bool;
    subscription_status : SubscriptionStatus;
  };

};
