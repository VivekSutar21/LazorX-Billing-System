package in.billing.system.controller;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.*;
import java.nio.file.Files;

@RestController
@RequestMapping("/reports")
public class ReportController {
    private static final String ANALYTICS_PATH =
            "D:/Billing-Software/billingsoftware-analytics";

    private static final String PYTHON_EXEC =
            "D:/Billing-Software/billingsoftware-analytics/venv/Scripts/python.exe";

    @GetMapping("/sales")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> generateSalesReport() throws Exception {

        ProcessBuilder pb = new ProcessBuilder(
                PYTHON_EXEC,
                "analytics_report.py"
        );

        pb.directory(new File(ANALYTICS_PATH));
        pb.redirectErrorStream(true);

        Process process = pb.start();
        BufferedReader reader = new BufferedReader(
                new InputStreamReader(process.getInputStream())
        );

        String line;
        while ((line = reader.readLine()) != null) {
            System.out.println(line);

        }
        int exitCode = process.waitFor();
        Thread.sleep(1000);

        if (exitCode != 0) {
            throw new RuntimeException("Python report generation failed.");
        }

        File file = new File(ANALYTICS_PATH + "/sales_report.xlsx");

        if (!file.exists()) {
            throw new RuntimeException("Report file not generated.");
        }

        byte[] fileBytes = Files.readAllBytes(file.toPath());

        HttpHeaders headers = new HttpHeaders();
//        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
        headers.setContentType(
                MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                )
        );

        headers.setContentDisposition(
                ContentDisposition.attachment()
                        .filename("sales_report.xlsx")
                        .build()
        );
        headers.setContentLength(fileBytes.length);

        return new ResponseEntity<>(fileBytes, headers, HttpStatus.OK);

    }
}
