package in.billing.system.service;

import com.razorpay.RazorpayException;
import in.billing.system.io.RazorpayOrderResponse;

public interface RazorpayService {

    RazorpayOrderResponse createOrder(Double amount, String currency) throws RazorpayException;
}
