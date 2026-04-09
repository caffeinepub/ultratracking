import Types "types";
import Time "mo:core/Time";
import List "mo:core/List";
import Array "mo:core/Array";
import Float "mo:core/Float";
import Int "mo:core/Int";

module {

  let THEFT_DROP_THRESHOLD : Float = 0.15;
  let THEFT_TIME_WINDOW_SECONDS : Float = 300.0;

  public type LogList   = List.List<Types.TelemetryEntry>;
  public type AlertList = List.List<Types.TheftAlert>;

  public func newLogs()   : LogList   { List.empty<Types.TelemetryEntry>() };
  public func newAlerts() : AlertList { List.empty<Types.TheftAlert>() };

  // ── Internal helpers ────────────────────────────────────────────────────────

  func deviceLogs(logs : LogList, device_id : Text) : LogList {
    logs.filter(func(e) { e.device_id == device_id })
  };

  func sortedAsc(entries : [Types.TelemetryEntry]) : [Types.TelemetryEntry] {
    entries.sort(func(a, b) { Int.compare(a.time, b.time) })
  };

  // Run theft detection for the device after a new entry was appended.
  func detectTheft(logs : LogList, alerts : AlertList, device_id : Text) {
    let now = Time.now();
    let windowNanos : Int = (THEFT_TIME_WINDOW_SECONDS * 1_000_000_000.0).toInt();
    let cutoff = now - windowNanos;

    let recent = deviceLogs(logs, device_id)
      .filter(func(e) { not e.ignition_status and e.time >= cutoff })
      .toArray();

    let sorted = sortedAsc(recent);
    let n = sorted.size();

    if (n < 2) { return };

    let first = sorted[0];
    let last  = sorted[n - 1];

    if (first.fuel_liters > 0.0) {
      let drop = (first.fuel_liters - last.fuel_liters) / first.fuel_liters;
      if (drop > THEFT_DROP_THRESHOLD) {
        let elapsed_ns : Int = last.time - first.time;
        let elapsed_s : Float = elapsed_ns.toFloat() / 1_000_000_000.0;
        let alert : Types.TheftAlert = {
          alert_id           = "alert-" # now.toText();
          device_id          = device_id;
          detected_at        = now;
          fuel_before        = first.fuel_liters;
          fuel_after         = last.fuel_liters;
          drop_percent       = drop * 100.0;
          time_window_seconds = elapsed_s;
          is_safe            = false;
        };
        alerts.add(alert);
      };
    };
  };

  // ── Public API ──────────────────────────────────────────────────────────────

  public func ingestTelemetry(logs : LogList, alerts : AlertList, entry : Types.TelemetryEntry) {
    logs.add(entry);
    detectTheft(logs, alerts, entry.device_id);
  };

  public func getLogsForDevice(logs : LogList, device_id : Text, from_time : Int, to_time : Int) : [Types.TelemetryEntry] {
    let filtered = logs
      .filter(func(e) {
        e.device_id == device_id and e.time >= from_time and e.time <= to_time
      })
      .toArray();
    sortedAsc(filtered)
  };

  public func getLatestTelemetry(logs : LogList, device_id : Text) : ?Types.TelemetryEntry {
    let devLogs = deviceLogs(logs, device_id);
    devLogs.max(func(a, b) { Int.compare(a.time, b.time) })
  };

  public func calculateEngineHours(logs : LogList, device_id : Text, from_time : Int, to_time : Int) : Types.EngineHoursResult {
    let filtered = logs
      .filter(func(e) {
        e.device_id == device_id and e.time >= from_time and e.time <= to_time
      })
      .toArray();
    let sorted = sortedAsc(filtered);

    var totalNanos : Int = 0;
    var ignOnStart : ?Int = null;

    for (entry in sorted.values()) {
      if (entry.ignition_status) {
        switch (ignOnStart) {
          case null { ignOnStart := ?entry.time };
          case _ {};
        };
      } else {
        switch (ignOnStart) {
          case (?start) {
            totalNanos += entry.time - start;
            ignOnStart := null;
          };
          case null {};
        };
      };
    };

    switch (ignOnStart) {
      case (?start) { totalNanos += to_time - start };
      case null {};
    };

    let total_hours : Float = totalNanos.toFloat() / 3_600_000_000_000.0;

    {
      device_id       = device_id;
      total_hours     = total_hours;
      date_range_start = from_time;
      date_range_end   = to_time;
    }
  };

  public func getTheftAlerts(alerts : AlertList, device_id : ?Text) : [Types.TheftAlert] {
    switch (device_id) {
      case null { alerts.toArray() };
      case (?id) {
        alerts.filter(func(a) { a.device_id == id }).toArray()
      };
    }
  };

  public func markAlertSafe(alerts : AlertList, alert_id : Text) : Bool {
    var found = false;
    alerts.mapInPlace(func(a) {
      if (a.alert_id == alert_id) {
        found := true;
        { a with is_safe = true }
      } else { a }
    });
    found
  };

  public func deleteAlert(alerts : AlertList, alert_id : Text) : Bool {
    let before = alerts.size();
    let remaining = alerts.filter(func(a) { a.alert_id != alert_id });
    alerts.clear();
    alerts.append(remaining);
    alerts.size() < before
  };

  public func getMovingAverageFuel(logs : LogList, device_id : Text, window : Nat) : Float {
    let devLogs = deviceLogs(logs, device_id);
    let total = devLogs.size();
    if (total == 0 or window == 0) { return 0.0 };

    let start : Int = if (total > window) { Int.fromNat(total - window) } else { 0 };
    let slice = devLogs.sliceToArray(start, Int.fromNat(total));
    let count = slice.size();
    if (count == 0) { return 0.0 };

    let sum = slice.foldLeft(0.0, func(acc, e) { acc + e.fuel_liters });
    sum / count.toFloat()
  };

  public func getDeviceStatus(logs : LogList, alerts : AlertList, device_id : Text) : Types.DeviceStatusInfo {
    let latestOpt = getLatestTelemetry(logs, device_id);

    let now = Time.now();
    let nanosPerDay : Int = 86_400_000_000_000;
    let midnightToday : Int = (now / nanosPerDay) * nanosPerDay;

    let hoursResult = calculateEngineHours(logs, device_id, midnightToday, now);

    let hasAlert = alerts.any(func(a) {
      a.device_id == device_id and not a.is_safe
    });

    {
      device_id           = device_id;
      last_telemetry      = latestOpt;
      engine_hours_today  = hoursResult.total_hours;
      has_theft_alert     = hasAlert;
      subscription_status = #Active;
    }
  };

};
