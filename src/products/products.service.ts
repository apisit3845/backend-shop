// src/products/products.service.ts
import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './schema/product.schema';
import { SearchProductDto } from './dto/search-product.dto';
import { safeUnlinkByRelativePath } from '../common/utils/file.utils';

@Injectable()
export class ProductsService {
  // Inject Product Model เข้ามาใช้งาน โดยเก็บไว้ในตัวแปรชื่อ productModel
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
  ) {}

  private toPublicImagePath(filePath: string): string {
    const normalized = filePath.replace(/\\/g, '/'); // กัน Windows path

    // ตัด 'uploads/' หรือ './uploads/' ออกให้หมด

    return normalized

      .replace(/^\.?\/?uploads\//, '')

      .replace(/^uploads\//, '');
  }

  async search(query: SearchProductDto): Promise<Product[]> {
    const filter: any = {};

    //  ค้นหาจากชื่อ
    if (query.name) {
      filter.name = { $regex: query.name, $options: 'i' };
    }

    // ช่วงราคา
    if (query.minPrice || query.maxPrice) {
      filter.price = {};
      if (query.minPrice) filter.price.$gte = Number(query.minPrice);
      if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
    }

    // เรียงราคาจากมากไปน้อย
    let sortOption = {};
    if (query.sort === 'price_desc') sortOption = { price: -1 };
    if (query.sort === 'price_asc') sortOption = { price: 1 };

    return this.productModel.find(filter).sort(sortOption).exec();
  }

  // --- สร้างสินค้า (Create) ---
  async create(dto: CreateProductDto, file?: Express.Multer.File) {
    const diskPath = file?.path?.replace(/\\/g, '/'); // เช่น uploads/products/uuid.jpg

    const imageUrl = diskPath ? this.toPublicImagePath(diskPath) : undefined; // products/uuid.jpg

    try {
      return await this.productModel.create({
        ...dto,

        ...(imageUrl ? { imageUrl } : {}),
      });
    } catch (err) {
      if (diskPath) await safeUnlinkByRelativePath(diskPath); // ลบ “disk path” เท่านั้น

      throw new InternalServerErrorException('Create product failed');
    }
  }
  // --- ดึงข้อมูลทั้งหมด (Read All) ---
  // Promise = สัญญาว่าจะคืนค่าในอนาคต (หลังจากรอการทำงานของ Database เสร็จ)
  async findAll(): Promise<Product[]> {
    // ใช้ .exec() เพื่อรันคำสั่ง Query และคืนค่า
    return this.productModel.find().exec();
  }

  // --- ดึงข้อมูลรายตัว (Read One) ---
  async findOne(id: string): Promise<Product> {
    // await รอผลลัพธ์จากการค้นหาใน Database เพื่อเก็บลงตัวแปร product ไปตรวจสอบต่อ
    const product = await this.productModel.findById(id).exec();

    // ดัก Error: ถ้าหาไม่เจอ ให้โยน Error 404 ออกไป
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return product;
  }

  // --- แก้ไขข้อมูล (Update) ---
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    const updatedProduct = await this.productModel
      .findByIdAndUpdate(
        id,
        updateProductDto,
        { new: true }, // สำคัญ!: Option นี้บอกให้คืนค่าข้อมูล "ใหม่" หลังแก้แล้วกลับมา (ถ้าไม่ใส่จะได้ค่าเก่า)
      )
      .exec();

    // ดัก Error: ถ้าหาไม่เจอ
    if (!updatedProduct) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return updatedProduct;
  }

  // --- ลบข้อมูล (Delete) ---
  async remove(id: string): Promise<Product> {
    const deletedProduct = await this.productModel.findByIdAndDelete(id).exec();

    // ดัก Error: ถ้าหาไม่เจอ
    if (!deletedProduct) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return deletedProduct;
  }
}
