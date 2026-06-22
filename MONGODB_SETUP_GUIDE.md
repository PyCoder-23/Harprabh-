# MongoDB Setup Guide

To finish the migration to a full-stack application, you need to create a free MongoDB database cluster on MongoDB Atlas and connect it to your application. Follow these step-by-step instructions.

## Step 1: Create a MongoDB Atlas Account
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and sign up for a free account.
2. Verify your email address if prompted.
3. Log in to your new MongoDB Atlas dashboard.

## Step 2: Create a New Cluster
1. On the dashboard, click on **Build a Database** (or "Create").
2. Choose the **M0 Free** cluster tier.
3. Select your preferred cloud provider (e.g., AWS) and a region closest to you.
4. Name your cluster (e.g., `HarprabhCluster`) and click **Create Cluster**.

## Step 3: Create a Database User
1. Under **Security Quickstart** (or in the left sidebar under "Database Access"), create a new database user.
2. Choose **Password** as the authentication method.
3. Enter a username (e.g., `admin`) and a secure password. **Important:** Save this password, you will need it later.
4. Click **Create User**.

## Step 4: Configure Network Access
1. In the left sidebar, click on **Network Access**.
2. Click **Add IP Address**.
3. Choose **Allow Access from Anywhere** (which adds `0.0.0.0/0`) to make development easy.
4. Click **Confirm**.

## Step 5: Get Your Connection String
1. In the left sidebar, click on **Database** under the "Deployment" section.
2. Click the **Connect** button next to your cluster.
3. Choose **Drivers** as your connection method.
4. Select **Node.js** as your driver and version **5.5 or later**.
5. Copy the connection string provided. It will look something like this:
   `mongodb+srv://<username>:<password>@cluster0.mongodb.net/?retryWrites=true&w=majority`

## Step 6: Update Your Environment Variables
1. Open the `.env` file located in the root of your project directory (`/Users/harleensingh/Desktop/Vibe Code Stuff/Harprabh Testing Site/.env`).
2. Replace the `MONGO_URI` value with the connection string you copied.
3. Replace `<username>` with the username you created in Step 3.
4. Replace `<password>` with the password you created in Step 3 (remove the `<` and `>`).
5. You can also specify the database name by adding it before the `?`, like this:
   `mongodb+srv://admin:mysecurepassword@cluster0.abcde.mongodb.net/harprabh_db?retryWrites=true&w=majority`

## Step 7: Seed and Start the Application
Once your `.env` file is updated with the correct MongoDB URI, open a new terminal in your project directory and run the following commands:

```bash
# 1. Seed the database with initial users and subjects
npm run seed

# 2. Start both the backend Express server and the React frontend
npm run dev:full
```

You can now log in using the seed users (e.g., username: `admin1`, password: `Password123!`).
