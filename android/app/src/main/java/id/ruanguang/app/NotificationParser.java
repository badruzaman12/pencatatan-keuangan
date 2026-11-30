package id.ruanguang.app;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class NotificationParser {
    static final String BCA_MOBILE_PACKAGE = "com.bca";

    private static final long MAX_AMOUNT = 1_000_000_000_000L;
    private static final Pattern CURRENCY_AMOUNT = Pattern.compile(
        "(?i)(?:\\bRp\\.?\\s*|\\bIDR\\s*)([0-9][0-9.,]{0,20})"
    );
    private static final Pattern LABELED_AMOUNT = Pattern.compile(
        "(?i)\\b(?:nominal|jumlah|sebesar|amount)\\s*[:=]?\\s*([0-9][0-9.,]{1,20})"
    );
    private static final Pattern INCOME = Pattern.compile(
        "(?iu)\\b(?:kredit|dana\\s+masuk|uang\\s+masuk|transfer\\s+masuk|transfer\\s+diterima|menerima\\s+transfer|setoran(?:\\s+masuk)?|incoming\\s+transfer|credited|received|deposit(?:ed)?|salary|gaji\\s+masuk|money\\s+received|payment\\s+received)\\b"
    );
    private static final Pattern EXPENSE = Pattern.compile(
        "(?iu)\\b(?:debit|dana\\s+keluar|uang\\s+keluar|transfer\\s+keluar|pembayaran|pembelian|tarik\\s+tunai|qris|purchase|payment(?!\\s+received)|debited|withdrawal|paid|spent|money\\s+sent|sent\\s+to|payment\\s+to|outgoing\\s+transfer)\\b"
    );
    private static final Pattern SECRET = Pattern.compile(
        "(?iu)\\b(?:otp|one[\\s-]*time[\\s-]*password|kode\\s+verifikasi|verification\\s+code|pin\\s+sementara)\\b"
    );
    private static final DateTimeFormatter DATE_FORMAT =
        DateTimeFormatter.ofPattern("yyyy-MM-dd", Locale.ROOT);

    private NotificationParser() {}

    static ParsedTransaction parse(String packageName, String title, String message, long postedAtMillis) {
        if (packageName == null || packageName.trim().isEmpty()) return null;

        String combined = ((title == null ? "" : title) + " " + (message == null ? "" : message))
            .replaceAll("\\s+", " ")
            .trim();
        if (combined.isEmpty() || combined.length() > 2048 || SECRET.matcher(combined).find()) return null;

        Matcher amountMatcher = CURRENCY_AMOUNT.matcher(combined);
        if (!amountMatcher.find()) amountMatcher = LABELED_AMOUNT.matcher(combined);
        if (!amountMatcher.find(0)) return null;

        long amount = parseAmount(amountMatcher.group(1));
        if (amount <= 0 || amount > MAX_AMOUNT) return null;

        boolean income = INCOME.matcher(combined).find();
        boolean expense = EXPENSE.matcher(combined).find();
        if (income == expense) return null;

        String type = income ? "income" : "expense";
        String identity = packageName + "|" + type + "|" + amount + "|" +
            postedAtMillis;

        String date = Instant.ofEpochMilli(postedAtMillis)
            .atZone(ZoneId.systemDefault())
            .toLocalDate()
            .format(DATE_FORMAT);
        return new ParsedTransaction(sha256(identity), type, amount, date);
    }

    private static long parseAmount(String rawAmount) {
        String amount = rawAmount.replaceAll("[^0-9.,]", "");
        while (amount.endsWith(".") || amount.endsWith(",")) {
            amount = amount.substring(0, amount.length() - 1);
        }
        if (amount.isEmpty()) return 0;

        int lastDot = amount.lastIndexOf('.');
        int lastComma = amount.lastIndexOf(',');
        boolean hasBothSeparators = lastDot >= 0 && lastComma >= 0;
        if (hasBothSeparators) {
            int decimalSeparator = Math.max(lastDot, lastComma);
            int decimalDigits = amount.length() - decimalSeparator - 1;
            if (decimalDigits == 1 || decimalDigits == 2) {
                if (!amount.substring(decimalSeparator + 1).matches("0+")) return 0;
                amount = amount.substring(0, decimalSeparator);
            } else if (decimalDigits != 3) {
                return 0;
            }
            if (!amount.matches("[0-9]+|[0-9]{1,3}(?:[.,][0-9]{3})+")) return 0;
        } else {
            int separator = Math.max(lastDot, lastComma);
            if (separator >= 0) {
                int occurrences = 0;
                char separatorChar = amount.charAt(separator);
                for (int index = 0; index < amount.length(); index++) {
                    if (amount.charAt(index) == separatorChar) occurrences++;
                }
                int trailingDigits = amount.length() - separator - 1;
                if (occurrences == 1 && trailingDigits >= 1 && trailingDigits <= 2) {
                    if (!amount.substring(separator + 1).matches("0+")) return 0;
                    amount = amount.substring(0, separator);
                } else if (occurrences > 1 &&
                    !amount.matches("[0-9]{1,3}(?:[.,][0-9]{3})+")) {
                    return 0;
                } else if (occurrences == 1 && trailingDigits != 3) {
                    return 0;
                }
            }
        }

        try {
            return Long.parseLong(amount.replaceAll("[^0-9]", ""));
        } catch (NumberFormatException exception) {
            return 0;
        }
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder output = new StringBuilder(digest.length * 2);
            for (byte item : digest) output.append(String.format(Locale.ROOT, "%02x", item));
            return output.toString();
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is required by Android.", exception);
        }
    }

    static final class ParsedTransaction {
        final String id;
        final String type;
        final long amount;
        final String date;

        ParsedTransaction(String id, String type, long amount, String date) {
            this.id = id;
            this.type = type;
            this.amount = amount;
            this.date = date;
        }
    }
}
