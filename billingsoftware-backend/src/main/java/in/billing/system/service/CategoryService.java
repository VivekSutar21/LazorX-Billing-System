package in.billing.system.service;

import in.billing.system.io.CategoryRequest;
import in.billing.system.io.CategoryResponse;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface CategoryService {

    CategoryResponse add(CategoryRequest request) throws IOException;

    List<CategoryResponse> read();

    void delete(String categoryId);
}
