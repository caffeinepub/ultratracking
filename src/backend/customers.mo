import Types "types";
import Time "mo:core/Time";
import List "mo:core/List";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";

module {

  public type Customer = Types.Customer;
  public type SubscriptionStatus = Types.SubscriptionStatus;
  public type CustomerList = List.List<Customer>;

  public func newList() : CustomerList { List.empty<Customer>() };

  public func createCustomer(customers : CustomerList, name : Text, contact : Text, subscription_expiry : Int) : Customer {
    let customer_id = Time.now().toText();
    let customer : Customer = {
      customer_id;
      name;
      contact;
      subscription_expiry;
      auto_disable = false;
      device_ids   = [];
      principal_id = null;
    };
    customers.add(customer);
    customer;
  };

  public func getCustomer(customers : CustomerList, customer_id : Text) : ?Customer {
    customers.find(func(c) { c.customer_id == customer_id });
  };

  public func getAllCustomers(customers : CustomerList) : [Customer] {
    customers.toArray();
  };

  public func getCustomerByPrincipal(customers : CustomerList, principal_id : Text) : ?Customer {
    customers.find(func(c) {
      switch (c.principal_id) {
        case (?pid) { pid == principal_id };
        case null   { false };
      };
    });
  };

  public func linkPrincipal(customers : CustomerList, customer_id : Text, principal_id : Text) : Bool {
    var found = false;
    customers.mapInPlace(func(c) {
      if (c.customer_id == customer_id) {
        found := true;
        { c with principal_id = ?principal_id };
      } else { c };
    });
    found;
  };

  public func updateSubscription(customers : CustomerList, customer_id : Text, expiry : Int, auto_disable : Bool) : Bool {
    var found = false;
    customers.mapInPlace(func(c) {
      if (c.customer_id == customer_id) {
        found := true;
        { c with subscription_expiry = expiry; auto_disable };
      } else { c };
    });
    found;
  };

  public func addDeviceToCustomer(customers : CustomerList, customer_id : Text, device_id : Text) : Bool {
    var found = false;
    customers.mapInPlace(func(c) {
      if (c.customer_id == customer_id) {
        found := true;
        let alreadyPresent = c.device_ids.find<Text>(func(d) { d == device_id }) != null;
        if (alreadyPresent) { c } else {
          { c with device_ids = c.device_ids.concat([device_id]) };
        };
      } else { c };
    });
    found;
  };

  public func removeDeviceFromCustomer(customers : CustomerList, customer_id : Text, device_id : Text) : Bool {
    var found = false;
    customers.mapInPlace(func(c) {
      if (c.customer_id == customer_id) {
        found := true;
        { c with device_ids = c.device_ids.filter<Text>(func(d) { d != device_id }) };
      } else { c };
    });
    found;
  };

  public func getSubscriptionStatus(customers : CustomerList, customer_id : Text) : SubscriptionStatus {
    let result = customers.find(func(c) { c.customer_id == customer_id });
    switch (result) {
      case null { Runtime.trap("Customer not found: " # customer_id) };
      case (?c) {
        if (c.auto_disable)                     { #Disabled }
        else if (c.subscription_expiry < Time.now()) { #Expired }
        else                                    { #Active };
      };
    };
  };

  public func deleteCustomer(customers : CustomerList, customer_id : Text) : Bool {
    let before    = customers.size();
    let remaining = customers.filter(func(c) { c.customer_id != customer_id });
    customers.clear();
    customers.append(remaining);
    customers.size() < before;
  };

  // Synchronous lookup — used in main.mo auth guards without await
  public func getAllCustomersSync(customers : CustomerList) : CustomerList {
    customers;
  };

  // Returns subscription status for a device by looking up the owning customer
  public func getSubscriptionStatusForDevice(customers : CustomerList, device_id : Text) : SubscriptionStatus {
    switch (customers.find(func(c) { c.device_ids.find<Text>(func(d) { d == device_id }) != null })) {
      case null { #Active };  // unlinked device → treat as active
      case (?c) {
        if (c.auto_disable)                     { #Disabled }
        else if (c.subscription_expiry < Time.now()) { #Expired }
        else                                    { #Active };
      };
    };
  };

};
