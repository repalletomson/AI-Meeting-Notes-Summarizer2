import emailjs from "@emailjs/browser";

function setupEmailJS() {
  const key = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  if (!key) throw new Error("EmailJS key missing");
  
  emailjs.init(key);
  return key;
}

function getEmailConfig() {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    throw new Error("Missing EmailJS configuration");
  }

  return { serviceId, templateId, publicKey };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function getRecipients(input) {
  if (!input) throw new Error("No recipients provided");

  let emails = [];
  
  if (typeof input === 'string') {
    emails = input.split(/[,;\n]/).map(e => e.trim()).filter(e => e);
  } else if (Array.isArray(input)) {
    emails = input;
  } else {
    throw new Error("Invalid recipient format");
  }

  if (emails.length === 0) throw new Error("Need at least one email");

  const badEmails = emails.filter(email => !isValidEmail(email));
  if (badEmails.length > 0) {
    throw new Error(`Bad emails: ${badEmails.join(", ")}`);
  }

  return emails;
}

export async function sendEmail(summary, recipients, subject) {
  try {
    if (!summary) throw new Error("Need summary content");

    const emails = getRecipients(recipients);
    const config = getEmailConfig();
    setupEmailJS();

    const emailData = {
      to_email: emails.join(", "),
      to_name: "Team",
      from_name: "Meeting Notes Summarizer", 
      subject: subject || "Meeting Summary",
      summary_content: summary.trim(),
      sent_date: new Date().toLocaleDateString(),
      sent_time: new Date().toLocaleTimeString(),
      recipient_count: emails.length,
      recipient_1: emails[0] || "",
      recipient_2: emails[1] || "",
      recipient_3: emails[2] || "",
    };

    const result = await emailjs.send(config.serviceId, config.templateId, emailData);

    if (result.status === 200 || result.text === "OK") {
      return {
        success: true,
        message: "Email sent successfully",
        recipients: emails,
        messageId: result.text,
        timestamp: new Date().toISOString(),
      };
    }
    
    throw new Error(`Send failed: ${result.text || result.status}`);
  }
  catch (error) {
    let msg = "Email send failed";

    if (error.status === 400) {
      if (error.text?.includes("template ID not found")) {
        msg = "Template not found - check your EmailJS setup";
      } else if (error.text?.includes("service ID not found")) {
        msg = "Service not found - check your EmailJS setup";
      } else {
        msg = `Config issue: ${error.text || "bad setup"}`;
      }
    } else if (error.status === 401) {
      msg = "Auth failed - check your public key";
    } else if (error.status === 403) {
      msg = "Access denied - check permissions";
    } else if (error.message) {
      msg = error.message;
    }

    return {
      success: false,
      error: msg,
      timestamp: new Date().toISOString(),
      statusCode: error.status,
    };
  }
}

export async function testEmailConfiguration() {
  try {
    const config = getEmailConfig();
    setupEmailJS();

    if (!emailjs.send) throw new Error("EmailJS not loaded");
    if (!config.serviceId.startsWith("service_")) throw new Error("Bad service ID format");
    if (!config.templateId.startsWith("template_")) throw new Error("Bad template ID format");
    if (config.publicKey.length < 10) throw new Error("Public key too short");

    return {
      success: true,
      message: "EmailJS setup looks good",
      config: {
        serviceId: config.serviceId,
        templateId: config.templateId,
        publicKeyConfigured: true,
        libraryLoaded: true,
      },
    };
  } catch (error) {
    let msg = "Config test failed";
    let info = "Check your EmailJS settings";

    if (error.status === 400) {
      if (error.text?.includes("template ID not found")) {
        msg = "Template not found";
        info = "Check your template in EmailJS dashboard";
      } else if (error.text?.includes("service ID not found")) {
        msg = "Service not found";
        info = "Check your service in EmailJS dashboard";
      } else {
        msg = `Config error: ${error.text || "bad setup"}`;
      }
    } else if (error.status === 401) {
      msg = "Auth failed";
      info = "Check your public key";
    } else if (error.message) {
      msg = error.message;
    }

    return {
      success: false,
      error: msg,
      details: info,
      statusCode: error.status,
    };
  }
}

export { isValidEmail };

export function formatRecipients(recipients) {
  try {
    const emails = getRecipients(recipients);
    return emails.join(", ");
  } catch {
    return "Invalid recipients";
  }
}
